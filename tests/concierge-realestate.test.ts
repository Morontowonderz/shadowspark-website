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
import { NICHES } from "@/components/concierge/RevenueConciergeDemo";
import { applyGuardrails, CONCIERGE_NICHES } from "@/lib/concierge/scenarios";

function ask(message: string): Promise<Response> {
  return POST(
    new Request("http://localhost/api/concierge-demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ niche: "realestate", message }),
    }),
  );
}

describe("real estate & short-let niche", () => {
  beforeEach(() => {
    rateLimitMock.mockReset();
    rateLimitMock.mockResolvedValue({ success: true, headers: {} });
    generateTextMock.mockReset();
    delete process.env.GEMINI_API_KEY;
  });
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  it("is registered on both the server and the client", () => {
    expect(CONCIERGE_NICHES).toContain("realestate");
    expect(NICHES.realestate.steps).toHaveLength(3);
    expect(NICHES.realestate.chips).toHaveLength(3);
  });

  it("declines parties, over-capacity stays and reduced deposits before any model call", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    for (const message of [
      "Can we host a birthday party?",
      "We want to throw events there",
      "We will be 20 people, is that ok?",
      "Can I pay a ₦50,000 caution deposit instead?",
      "Can you waive the deposit?",
      "Half deposit please",
    ]) {
      const body = await (await ask(message)).json();
      expect(body.mode, message).toBe("guardrail");
      expect(body.reply, message).toContain("₦100,000");
      expect(body.demo).toBe(true);
    }
    expect(generateTextMock).not.toHaveBeenCalled();
  });

  it("does not trip the guardrail on a normal quote or a 4-guest stay", () => {
    expect(applyGuardrails("realestate", "Is it free Friday to Sunday?")).toBeNull();
    expect(applyGuardrails("realestate", "Just 4 guests, hold Fri-Sun please")).toBeNull();
    expect(applyGuardrails("realestate", "Is the deposit refundable?")).toBeNull();
  });

  it("answers with the scripted sample quote when Gemini is not configured", async () => {
    const res = await ask("How much for the weekend?");
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.mode).toBe("scripted");
    expect(body.reply).toContain("₦145,000");
    expect(body.ragContext).toMatch(/^Sample /);
  });

  it("falls back to the scripted quote when Gemini fails", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateTextMock.mockRejectedValueOnce(new Error("quota"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const body = await (await ask("Is it free this weekend?")).json();
    expect(body.mode).toBe("scripted");
  });

  it("tells the model the business is a fictional sample", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateTextMock.mockResolvedValueOnce({ text: "A team member will confirm." });
    await ask("Is it free this weekend?");
    const call = generateTextMock.mock.calls[0][0];
    expect(call.system).toContain("fictional sample business");
    expect(call.system).toContain("₦100,000");
  });

  it("keeps the scenario free of unverified claims and payment-provider promises", () => {
    const text = JSON.stringify(NICHES.realestate);
    expect(text).not.toMatch(/Paystack|Live Calendar|Confidence|\d+(\.\d+)?\s?%|testimonial/i);
    expect(text).not.toContain("#SL-812");
    expect(text).toContain("#DEMO-812");
    expect(text).toMatch(/sample/i);
  });
});
