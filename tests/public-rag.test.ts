import { expect, it } from "vitest";
import { retrieveRagContext } from "@/lib/rag/retrieve";

it.each([
  ["pricing", "pricing"],
  ["How do I contact ShadowSpark?", "contact"],
  ["privacy policy", "privacy"],
  ["encryption", "security"],
])("retrieves public evidence for %s", async (query, path) => {
  const result = await retrieveRagContext({ query });
  expect(result?.hits[0].chunk.url).toBe("https://shadowspark-tech.com/" + path);
  expect(result?.hits[0].score).toBeGreaterThanOrEqual(0.08);
});

it("abstains for unknown terms", async () => {
  expect(await retrieveRagContext({ query: "lunar geology" })).toBeNull();
});
