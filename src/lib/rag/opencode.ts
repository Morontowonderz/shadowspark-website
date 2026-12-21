export async function openCodeEmbeddings(values: string[], model: string) {
  const key = process.env.OPENCODE_API_KEY?.trim();
  if (!key) throw new Error("Missing OPENCODE_API_KEY");
  const result: number[][] = [];
  for (const input of values) {
    const response = await fetch("https://opencode.ai/inference/openai/v1/embeddings", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, input }),
    });
    if (!response.ok) throw new Error(`OpenCode embeddings HTTP ${response.status}`);
    const vector = (await response.json()).data?.[0]?.embedding;
    if (!Array.isArray(vector) || !vector.length || !vector.every(Number.isFinite)
      || (result.length && result[0]?.length !== vector.length)) {
      throw new Error("Invalid OpenCode embedding");
    }
    result.push(vector);
  }
  return result;
}
