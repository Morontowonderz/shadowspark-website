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

it("routes pricing to a written quote without a model key", async () => {
  const { vi } = await import("vitest");
  vi.stubEnv("GEMINI_API_KEY", "");
  try {
    const { POST } = await import("@/app/api/assistant/route");
    const response = await POST(new Request("https://shadowspark-tech.com/api/assistant", {
      method: "POST", body: JSON.stringify({messages:[{role:"user",content:"pricing"}]}),
    }));
    const body = await response.text();
    expect(body).toContain("written quote");
    expect(body).toContain("https://shadowspark-tech.com/contact");
    expect(body).not.toContain("Open LodgistLive");
  } finally {
    vi.unstubAllEnvs();
  }
});
