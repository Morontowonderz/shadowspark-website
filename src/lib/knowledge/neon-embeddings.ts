const MODEL = "qwen3-embedding-0-6b";
const DIMENSIONS = 1024;
const BATCH_SIZE = 32;
const QUERY_INSTRUCTION =
  "Instruct: Given a question, retrieve relevant passages that answer the question\nQuery: ";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNumberArray(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "number" && Number.isFinite(item))
  );
}

async function requestEmbeddings(inputs: string[]): Promise<number[][]> {
  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL?.trim();
  const token = process.env.NEON_AI_GATEWAY_TOKEN?.trim();
  if (!baseUrl || !token) {
    throw new Error(
      "NEON_AI_GATEWAY_BASE_URL and NEON_AI_GATEWAY_TOKEN must be configured",
    );
  }

  if (!URL.canParse(baseUrl)) {
    throw new Error("NEON_AI_GATEWAY_BASE_URL must be a valid HTTPS host without a path");
  }
  const gatewayUrl = new URL(baseUrl);
  if (
    gatewayUrl.protocol !== "https:" ||
    (gatewayUrl.pathname !== "" && gatewayUrl.pathname !== "/") ||
    gatewayUrl.search !== "" ||
    gatewayUrl.hash !== "" ||
    gatewayUrl.username !== "" ||
    gatewayUrl.password !== ""
  ) {
    throw new Error("NEON_AI_GATEWAY_BASE_URL must be an HTTPS host without a path");
  }

  const response = await fetch(`${gatewayUrl.origin}/v1/embeddings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      input: inputs,
      dimensions: DIMENSIONS,
      encoding_format: "float",
    }),
  });

  if (!response.ok) {
    throw new Error(`Neon AI Gateway embeddings request failed (${response.status})`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new Error("Neon AI Gateway returned an invalid embeddings response");
  }

  const embeddings: Array<number[] | undefined> = Array(inputs.length);
  for (const item of payload.data) {
    if (
      !isRecord(item) ||
      typeof item.index !== "number" ||
      !Number.isInteger(item.index)
    ) {
      throw new Error("Neon AI Gateway returned an invalid embedding index");
    }

    const index = item.index;
    if (index < 0 || index >= inputs.length || embeddings[index]) {
      throw new Error("Neon AI Gateway returned duplicate or out-of-range embeddings");
    }
    if (!isNumberArray(item.embedding) || item.embedding.length !== DIMENSIONS) {
      throw new Error(`Neon AI Gateway embeddings must contain ${DIMENSIONS} finite numbers`);
    }
    embeddings[index] = item.embedding;
  }

  return Array.from({ length: inputs.length }, (_, index) => {
    const embedding = embeddings[index];
    if (!embedding) {
      throw new Error(`Neon AI Gateway omitted embedding ${index}`);
    }
    return embedding;
  });
}

export async function embedQuery(query: string): Promise<number[]> {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    throw new Error("Cannot embed an empty query");
  }

  const [embedding] = await requestEmbeddings([
    `${QUERY_INSTRUCTION}${normalizedQuery}`,
  ]);
  if (!embedding) {
    throw new Error("Neon AI Gateway returned no query embedding");
  }
  return embedding;
}

export async function embedDocuments(documents: string[]): Promise<number[][]> {
  if (documents.some((document) => !document.trim())) {
    throw new Error("Cannot embed an empty document");
  }

  const embeddings: number[][] = [];
  for (let offset = 0; offset < documents.length; offset += BATCH_SIZE) {
    const batch = documents.slice(offset, offset + BATCH_SIZE);
    embeddings.push(...(await requestEmbeddings(batch)));
  }
  return embeddings;
}
