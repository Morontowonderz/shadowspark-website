import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { rateLimitMock, generateTextMock } = vi.hoisted(() => ({
  rateLimitMock: vi.fn(),
  generateTextMock: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({ rateLimit: rateLimitMock }));
vi.mock("ai", () => ({ generateText: generateTextMock }));
vi.mock("@ai-sdk/google", () => ({
  createGoogleGenerativeAI: () => (model: string) => ({ model }),
}));

import { POST } from "@/app/api/concierge-demo/route";

function demoRequest(body: string, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/concierge-demo", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

describe("POST /api/concierge-demo", () => {
  beforeEach(() => {
    rateLimitMock.mockReset();
    rateLimitMock.mockResolvedValue({ success: true, headers: {} });
    generateTextMock.mockReset();
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    vi.restoreAllMocks();
  });

  it("rejects malformed JSON", async () => {
    const res = await POST(demoRequest("{"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid request body" });
  });

  it("rejects an empty message, an unknown niche and unknown fields", async () => {
    for (const body of [
      { niche: "ac", message: "   " },
      { niche: "casino", message: "hi" },
      { niche: "ac", message: "hi", extra: true },
      { niche: "ac", message: "hi", history: [{ direction: "sideways", text: "x" }] },
    ]) {
      const res = await POST(demoRequest(JSON.stringify(body)));
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe("Validation failed");
    }
  });

  it("rejects messages over 500 characters", async () => {
    const res = await POST(demoRequest(JSON.stringify({ niche: "ac", message: "a".repeat(501) })));
    expect(res.status).toBe(400);
  });

  it("rejects oversized bodies with 413", async () => {
    const big = JSON.stringify({ niche: "ac", message: "hi", pad: "x".repeat(9_000) });
    expect((await POST(demoRequest(big))).status).toBe(413);
    expect((await POST(demoRequest("{}", { "content-length": "999999" }))).status).toBe(413);
  });

  it("returns 429 when the rate limit is exceeded", async () => {
    rateLimitMock.mockResolvedValueOnce({ success: false, headers: { "Retry-After": "60" } });
    const res = await POST(demoRequest(JSON.stringify({ niche: "ac", message: "hi" })));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
  });

  it("keeps working when the rate-limit backend throws", async () => {
    rateLimitMock.mockRejectedValueOnce(new Error("redis down"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await POST(demoRequest(JSON.stringify({ niche: "ac", message: "hi" })));
    expect(res.status).toBe(200);
  });

  it("enforces the AC discount floor before any model call", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const res = await POST(demoRequest(JSON.stringify({ niche: "ac", message: "Can you do ₦38,000?" })));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.mode).toBe("guardrail");
    expect(body.demo).toBe(true);
    expect(body.reply).toContain("₦45,000");
    expect(generateTextMock).not.toHaveBeenCalled();
  });

  it("blocks clinical advice and unrealistic delivery promises", async () => {
    const clinic = await (await POST(demoRequest(JSON.stringify({ niche: "clinic", message: "What dose of antibiotic for fever?" })))).json();
    expect(clinic.mode).toBe("guardrail");
    expect(clinic.reply).toMatch(/can't give medical/i);
    const logistics = await (await POST(demoRequest(JSON.stringify({ niche: "logistics", message: "Guarantee under 30 minutes?" })))).json();
    expect(logistics.mode).toBe("guardrail");
  });

  it("uses the scripted reply when GEMINI_API_KEY is not set", async () => {
    const res = await POST(demoRequest(JSON.stringify({ niche: "clinic", message: "Do I need to fast?" })));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.mode).toBe("scripted");
    expect(body.reply).toContain("₦28,500");
    expect(generateTextMock).not.toHaveBeenCalled();
  });

  it("falls back to the scripted reply when Gemini fails", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateTextMock.mockRejectedValueOnce(new Error("quota"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await POST(demoRequest(JSON.stringify({ niche: "logistics", message: "How much to VI?" })));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.mode).toBe("scripted");
    expect(body.reply).toContain("₦4,800");
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain("How much to VI?");
  });

  it("uses Gemini when the key is set and passes trimmed history", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateTextMock.mockResolvedValueOnce({ text: "  Yes, 10:00 AM works.  " });
    const history = Array.from({ length: 10 }, (_, i) => ({ direction: i % 2 ? "out" : "in", text: `turn ${i}` }));
    const res = await POST(demoRequest(JSON.stringify({ niche: "ac", message: "Is tomorrow morning free?", history })));
    const body = await res.json();
    expect(body).toMatchObject({ mode: "llm", reply: "Yes, 10:00 AM works.", demo: true });
    const call = generateTextMock.mock.calls[0][0];
    expect(call.system).toContain("DEMO");
    expect(call.messages).toHaveLength(7);
  });

  it("uses the scripted reply when Gemini returns empty text", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateTextMock.mockResolvedValueOnce({ text: "   " });
    const body = await (await POST(demoRequest(JSON.stringify({ message: "hello" })))).json();
    expect(body.mode).toBe("scripted");
  });
});
