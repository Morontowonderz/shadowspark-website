import { prisma } from "@/lib/prisma";
import { semanticSearchCache } from "@/lib/knowledge/cache";
import { embedQuery } from "@/lib/knowledge/neon-embeddings";

type KnowledgeEmbeddingSearchRow = {
  text: string;
  source: string;
  type: string;
  similarity: number;
};

export async function semanticSearch(
  query: string,
  limit: number = 5
): Promise<string[]> {
  const cached = semanticSearchCache.get(query);
  if (cached && cached.limit >= limit) {
    return cached.results.slice(0, limit);
  }

  try {
    const vector = await embedQuery(query);
    const vectorStr = `[${vector.join(",")}]`;

    const results = await prisma.$queryRaw<KnowledgeEmbeddingSearchRow[]>`
      SELECT text, source, type,
             1 - (embedding <=> ${vectorStr}::vector) AS similarity
      FROM "KnowledgeEmbedding"
      ORDER BY embedding <=> ${vectorStr}::vector
      LIMIT ${limit}
    `;
    const formattedResults = results.map((r) => `[Source: ${r.source} | ${r.type}]\n${r.text}`);
    semanticSearchCache.set(query, { results: formattedResults, limit });
    return formattedResults;
  } catch (e) {
    console.error("[Semantic search error]", e);
    return [];
  }
}
