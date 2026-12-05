import fs from 'fs/promises';
import path from 'path';
import { PrismaClient } from '../src/generated/prisma/client/index.js';
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { embedDocuments } from '../src/lib/knowledge/neon-embeddings.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const MIN_CHUNK_SIZE = 400;
const MAX_CHUNK_SIZE = 500;
const CHUNK_OVERLAP = 100;

interface Chunk {
  chunkId: number;
  source: string;
  url?: string;
  type: string;
  text: string;
}

interface KnowledgeSegment {
  chunkId: number;
  source: string;
  url?: string;
  type: string;
  text: string;
}

function splitIntoOverlappingSegments(text: string): string[] {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized) return [];
  if (normalized.length <= MAX_CHUNK_SIZE) return [normalized];

  const segments: string[] = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(normalized.length, start + MAX_CHUNK_SIZE);

    if (end < normalized.length) {
      const window = normalized.slice(start, end);
      const breakIndex = Math.max(
        window.lastIndexOf('. '),
        window.lastIndexOf('! '),
        window.lastIndexOf('? '),
        window.lastIndexOf('\n'),
        window.lastIndexOf(' ')
      );

      if (breakIndex >= MIN_CHUNK_SIZE) {
        end = start + breakIndex + 1;
      }
    }

    const segment = normalized.slice(start, end).trim();
    if (segment) {
      segments.push(segment);
    }

    if (end >= normalized.length) {
      break;
    }

    start = end - CHUNK_OVERLAP;
  }

  return segments;
}

function expandChunk(chunk: Chunk): KnowledgeSegment[] {
  return splitIntoOverlappingSegments(chunk.text).map((text, index) => ({
    chunkId: (chunk.chunkId * 1000) + index,
    source: chunk.source,
    url: chunk.url,
    type: chunk.type,
    text,
  }));
}

async function getKnowledgeEmbeddingColumns(): Promise<Set<string>> {
  const columns = await prisma.$queryRaw<Array<{ column_name: string }>>`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'KnowledgeEmbedding'
  `;

  return new Set(columns.map((column) => column.column_name));
}

async function insertSegment(segment: KnowledgeSegment, vectorStr: string, columns: Set<string>, crawledAt: string) {
  const metadata = { crawledAt };

  try {
    if (columns.has('metadata')) {
      await prisma.$executeRaw`
        INSERT INTO "KnowledgeEmbedding" (
          id, "chunkId", source, url, type, text, embedding, "createdAt", "updatedAt", metadata
        )
        VALUES (
          gen_random_uuid(),
          ${segment.chunkId},
          ${segment.source},
          ${segment.url ?? segment.source},
          ${segment.type},
          ${segment.text},
          ${vectorStr}::vector,
          NOW(),
          NOW(),
          ${metadata}::jsonb
        )
        ON CONFLICT ("chunkId") DO NOTHING
      `;
      return;
    }

    await prisma.$executeRaw`
      INSERT INTO "KnowledgeEmbedding" (
        id, "chunkId", source, url, type, text, embedding, "createdAt", "updatedAt"
      )
      VALUES (
        gen_random_uuid(),
        ${segment.chunkId},
        ${segment.source},
        ${segment.url ?? segment.source},
        ${segment.type},
        ${segment.text},
        ${vectorStr}::vector,
        NOW(),
        NOW()
      )
      ON CONFLICT ("chunkId") DO NOTHING
    `;
  } catch (error) {
    console.error(`Error inserting segment ${segment.chunkId}:`, error);
    throw error;
  }
}

async function main() {
  const dataPath = path.join(process.cwd(), 'data', 'firecrawl-knowledge.json');
  const raw = await fs.readFile(dataPath, 'utf-8');
  const chunks: Chunk[] = JSON.parse(raw);
  
  // LIMIT for demonstration
  
  const segments = chunks.flatMap(expandChunk);
  const columns = await getKnowledgeEmbeddingColumns();
  
  let crawledAt: string;
  try {
    const stats = await fs.stat(dataPath);
    crawledAt = stats.mtime.toISOString();
  } catch {
    crawledAt = new Date().toISOString();
  }
  
  console.log(`Embedding ${segments.length} segments from ${chunks.length} source chunks...`);

  const vectors = await embedDocuments(segments.map((segment) => segment.text));
  let success = 0;
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index];
    const vector = vectors[index];
    if (!segment || !vector) {
      throw new Error(`Missing embedding for segment ${index}`);
    }

    try {
      const vectorStr = `[${vector.join(',')}]`;
      await insertSegment(segment, vectorStr, columns, crawledAt);
      success++;
      if (success % 50 === 0) console.log(`  ${success} chunks embedded`);
    } catch (e) {
      console.error(`Failed chunk ${segment.chunkId}:`, e);
    }
  }
  console.log(`✅ Embedded ${success} chunks.`);
}

main().finally(() => prisma.$disconnect());
