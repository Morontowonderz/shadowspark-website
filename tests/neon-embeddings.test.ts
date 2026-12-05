import { afterEach, describe, expect, it, vi } from "vitest";

import { embedDocuments, embedQuery } from "@/lib/knowledge/neon-embeddings";

const TEST_TOKEN = "test-neon-token";

function embedding(value: number): number[] {
  return Array(1024).fill(value);
}

function configureGateway() {
  vi.stubEnv("NEON_AI_GATEWAY_BASE_URL", "https://gateway.test");
  vi.stubEnv("NEON_AI_GATEWAY_TOKEN", TEST_TOKEN);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Neon AI Gateway embeddings", () => {
  it("sends Qwen query instructions and validates the returned vector", async () => {
    configureGateway();
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init: RequestInit) => {
        expect(input).toBe("https://gateway.test/v1/embeddings");
        expect(init.method).toBe("POST");
        return {
          ok: true,
          json: async () => ({
            data: [{ index: 0, embedding: embedding(0.25) }],
          }),
        } as Response;
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await embedQuery("how does pricing work?");
    const request = fetchMock.mock.calls[0]?.[1];
    const body = JSON.parse(String(request?.body)) as {
      model: string;
      input: string[];
      dimensions: number;
      encoding_format: string;
    };

    expect(result).toHaveLength(1024);
    expect(body).toEqual({
      model: "qwen3-embedding-0-6b",
      input: [
        "Instruct: Given a question, retrieve relevant passages that answer the question\nQuery: how does pricing work?",
      ],
      dimensions: 1024,
      encoding_format: "float",
    });
    expect(request?.headers).toMatchObject({
      Authorization: `Bearer ${TEST_TOKEN}`,
    });
  });

  it("batches documents and preserves input order using response indices", async () => {
    configureGateway();
    let requestNumber = 0;
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init: RequestInit) => {
        expect(input).toBe("https://gateway.test/v1/embeddings");
        const body = JSON.parse(String(init.body)) as { input: string[] };
        const batchNumber = requestNumber++;
        const data = body.input
          .map((_, index) => ({
            index,
            embedding: embedding(batchNumber * 32 + index),
          }))
          .reverse();

        return {
          ok: true,
          json: async () => ({ data }),
        } as Response;
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await embedDocuments(
      Array.from({ length: 33 }, (_, index) => `document ${index}`),
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toHaveLength(33);
    expect(result[0]?.[0]).toBe(0);
    expect(result[31]?.[0]).toBe(31);
    expect(result[32]?.[0]).toBe(32);
  });

  it("fails explicitly when credentials are missing", async () => {
    vi.stubEnv("NEON_AI_GATEWAY_BASE_URL", "");
    vi.stubEnv("NEON_AI_GATEWAY_TOKEN", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(embedQuery("query")).rejects.toThrow(
      "NEON_AI_GATEWAY_BASE_URL and NEON_AI_GATEWAY_TOKEN must be configured",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects incomplete gateway responses", async () => {
    configureGateway();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: [] }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(embedQuery("query")).rejects.toThrow(
      "Neon AI Gateway omitted embedding 0",
    );
  });
});
