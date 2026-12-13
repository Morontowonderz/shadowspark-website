import fs from 'fs';
import path from 'path';

type KnowledgeChunk = {
  url?: string;
  text: string;
  chunkId?: number;
  source?: string;
  type?: string;
  verified?: boolean;
  score?: number;
};

export function retrieveCompetitiveContext(query: string): string {
  try {
    const filePath = path.join(process.cwd(), 'data', 'firecrawl-knowledge.json');
    if (!fs.existsSync(filePath)) return "";

    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as KnowledgeChunk[];

    const keywords = query.toLowerCase().split(/\W+/).filter(w => w.length > 3);
    if (keywords.length === 0) return "";

    const scored = data.map((chunk) => {
      let score = 0;
      keywords.forEach(kw => {
        if (chunk.text.toLowerCase().includes(kw)) score++;
      });
      return { ...chunk, score };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

    if (scored.length === 0) return "";

    return scored.map((c) => `[Competitor Data - ${c.url}]\n${c.text}`).join("\n\n");
  } catch (error) {
    console.error("[RAG STORE ERROR]", error);
    return "";
  }
}