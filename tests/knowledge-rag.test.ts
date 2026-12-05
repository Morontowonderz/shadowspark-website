import { beforeEach, describe, expect, it, vi } from "vitest";

import { semanticSearch } from "@/lib/knowledge/embedding-store";
import {
  retrieveCompetitiveContext,
  retrieveWithEmbeddings,
} from "@/lib/knowledge/rag/rag-store";

vi.mock("@/lib/knowledge/embedding-store", () => ({
  semanticSearch: vi.fn(),
}));

const semanticSearchMock = vi.mocked(semanticSearch);

describe("retrieveWithEmbeddings", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns pgvector search results joined as context", async () => {
    semanticSearchMock.mockResolvedValue([
      "[Source: pricing | pricing]\nFirst match",
      "[Source: features | features]\nSecond match",
    ]);

    await expect(retrieveWithEmbeddings("pricing options")).resolves.toBe(
      "[Source: pricing | pricing]\nFirst match\n\n---\n\n[Source: features | features]\nSecond match",
    );
    expect(semanticSearchMock).toHaveBeenCalledWith("pricing options");
  });

  it("uses the existing lexical retrieval when vector search has no matches", async () => {
    semanticSearchMock.mockResolvedValue([]);

    await expect(retrieveWithEmbeddings("pricing")).resolves.toBe(
      retrieveCompetitiveContext("pricing"),
    );
  });

  it("does not make an embedding request for an empty query", async () => {
    await expect(retrieveWithEmbeddings("  \n ")).resolves.toBe("");
    expect(semanticSearchMock).not.toHaveBeenCalled();
  });
});
