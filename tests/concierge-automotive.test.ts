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
import { applyGuardrails, CONCIERGE_NICHES, NICHE_LABELS } from "@/lib/concierge/scenarios";

function ask(message: string): Promise<Response> {
  return POST(
    new Request("http://localhost/api/concierge-demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ niche: "automotive", message }),
    }),
  );
}

describe("auto repair & diagnostics niche", () => {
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
    expect(CONCIERGE_NICHES).toContain("automotive");
    expect(NICHE_LABELS.automotive).toBe("Auto Repair & Diagnostics");
    expect(NICHES.automotive.steps).toHaveLength(3);
    expect(NICHES.automotive.chips).toHaveLength(3);
  });

  it("declines roadside brake work and longer warranties before any model call", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    for (const message of [
      "Can your mechanic patch the brakes at my office car park?",
      "Can you do it roadside?",
      "Give me a 6 months warranty",
      "I want a 1 year guarantee on the pads",
      "Is there a lifetime warranty?",
    ]) {
      const body = await (await ask(message)).json();
      expect(body.mode, message).toBe("guardrail");
      expect(body.reply, message).toContain("90-day / 5,000 km");
      expect(body.demo).toBe(true);
    }
    expect(generateTextMock).not.toHaveBeenCalled();
  });

  it("does not trip the guardrail on a normal quote or a plain warranty question", () => {
    expect(applyGuardrails("automotive", "How much for front brake pads on a 2018 Camry?")).toBeNull();
    expect(applyGuardrails("automotive", "Do you have a bay free tomorrow morning?")).toBeNull();
    expect(applyGuardrails("automotive", "What warranty do the repairs carry?")).toBeNull();
    expect(applyGuardrails("automotive", "Is the 3 month old battery covered?")).toBeNull();
  });

  it("answers with the scripted sample quote when Gemini is not configured", async () => {
    const res = await ask("How much for brake pads and a scan?");
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.mode).toBe("scripted");
    expect(body.reply).toContain("₦68,000");
    expect(body.ragContext).toMatch(/^Sample /);
  });

  it("falls back to the scripted quote when Gemini fails", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateTextMock.mockRejectedValueOnce(new Error("quota"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const body = await (await ask("Is a bay free tomorrow?")).json();
    expect(body.mode).toBe("scripted");
  });

  it("tells the model the business is a fictional sample with the workshop rules", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateTextMock.mockResolvedValueOnce({ text: "A service advisor will confirm." });
    await ask("Is a bay free tomorrow?");
    const call = generateTextMock.mock.calls[0][0];
    expect(call.system).toContain("fictional sample business");
    expect(call.system).toContain("₦68,000");
    expect(call.system).toContain("90-day / 5,000 km");
  });

  it("keeps the scenario free of unverified claims and payment-provider promises", () => {
    const text = JSON.stringify(NICHES.automotive);
    expect(text).not.toMatch(/Paystack|Live Calendar|Confidence|\d+(\.\d+)?\s?%|testimonial|gate pass|SMS/i);
    expect(text).not.toContain("#AC-304");
    expect(text).toContain("#DEMO-304");
    expect(text).toMatch(/sample/i);
  });
});
