import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { rateLimitMock, leadFindUnique, leadCreate, leadUpdate } = vi.hoisted(() => ({
  rateLimitMock: vi.fn(),
  leadFindUnique: vi.fn(),
  leadCreate: vi.fn(),
  leadUpdate: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({ rateLimit: rateLimitMock }));
vi.mock("@/lib/prisma", () => ({
  prisma: { systemEvent: { create: vi.fn(), updateMany: vi.fn() }, lead: { findUnique: leadFindUnique, create: leadCreate, update: leadUpdate } },
}));

import { POST } from "@/app/api/audit-lead/route";

const validLead = {
  source: "audit_modal",
  niche: "AC & Home Services",
  contactName: "Ada Obi",
  phoneOrWhatsapp: "0803 000 0000",
  businessName: "Sample Cooling Ltd",
  email: "Ada@Example.com",
  monthlyLeadsEstimate: "100–500 / mo",
  notes: "We lose leads after 9pm.",
};

function auditRequest(body: string, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/audit-lead", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

describe("POST /api/audit-lead", () => {
  beforeEach(() => {
    rateLimitMock.mockReset();
    rateLimitMock.mockResolvedValue({ success: true, headers: {} });
    leadFindUnique.mockReset();
    leadCreate.mockReset();
    leadUpdate.mockReset();
    leadFindUnique.mockResolvedValue(null);
    leadCreate.mockResolvedValue({ id: "lead-1" });
    leadUpdate.mockResolvedValue({ id: "lead-1" });
    vi.stubEnv("SHADOWSPARK_LEAD_WEBHOOK_SECRET", "");
    delete process.env.SHADOWSPARK_LEAD_WEBHOOK_URL;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    delete process.env.SHADOWSPARK_LEAD_WEBHOOK_URL;
  });

  it("rejects malformed JSON", async () => {
    const res = await POST(auditRequest("{"));
    expect(res.status).toBe(400);
    expect(leadCreate).not.toHaveBeenCalled();
  });

  it("validates name, phone, email and unknown fields", async () => {
    const res = await POST(
      auditRequest(JSON.stringify({ niche: "ac", contactName: "A", phoneOrWhatsapp: "call me", email: "nope", extra: 1 })),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Validation failed");
    expect(leadCreate).not.toHaveBeenCalled();
  });

  it("rejects oversized bodies with 413", async () => {
    const res = await POST(auditRequest(JSON.stringify({ ...validLead, notes: "x".repeat(7_000) })));
    expect(res.status).toBe(413);
  });

  it("returns 429 when rate limited", async () => {
    rateLimitMock.mockResolvedValueOnce({ success: false, headers: { "Retry-After": "60" } });
    const res = await POST(auditRequest(JSON.stringify(validLead)));
    expect(res.status).toBe(429);
    expect(leadFindUnique).not.toHaveBeenCalled();
  });

  it("saves a new lead on the existing Lead table with a normalised phone", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(auditRequest(JSON.stringify(validLead)));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, mode: "saved" });
    expect(leadCreate).toHaveBeenCalledWith({
      data: {
        phoneNumber: "+2348030000000",
        email: "ada@example.com",
        status: "NEW",
        intent: "revenue-audit",
        lastMessage: validLead.notes,
        metadata: {
          source: "revenue-concierge-audit",
          form: "audit_modal",
          niche: validLead.niche,
          name: validLead.contactName,
          company: validLead.businessName,
          monthlyLeadVolume: validLead.monthlyLeadsEstimate,
          message: validLead.notes,
        },
      },
      select: { id: true },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("updates an existing lead and keeps its metadata", async () => {
    leadFindUnique.mockResolvedValueOnce({ id: "lead-9", metadata: { source: "website-contact", score: 3 } });
    const res = await POST(auditRequest(JSON.stringify(validLead)));
    expect(res.status).toBe(200);
    expect(leadCreate).not.toHaveBeenCalled();
    expect(leadUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "lead-9" },
        data: expect.objectContaining({
          metadata: expect.objectContaining({ score: 3, source: "revenue-concierge-audit" }),
        }),
      }),
    );
  });

  it("falls back to WhatsApp when the database is down and no webhook is set", async () => {
    leadFindUnique.mockRejectedValue(new Error("DATABASE_URL is not set"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await POST(auditRequest(JSON.stringify(validLead)));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, mode: "whatsapp_fallback" });
    const logged = JSON.stringify(errorSpy.mock.calls);
    expect(logged).not.toContain("0803");
    expect(logged).not.toContain("example.com");
  });

  it("does not transmit data without a signing secret", async () => {
    process.env.SHADOWSPARK_LEAD_WEBHOOK_URL = "https://hooks.example.test/lead";
    const send = vi.fn();
    vi.stubGlobal("fetch", send);
    await POST(auditRequest(JSON.stringify(validLead)));
    expect(send).not.toHaveBeenCalled();
  });

  it("counts a successful webhook forward as saved when the database is down", async () => {
    leadFindUnique.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    process.env.SHADOWSPARK_LEAD_WEBHOOK_URL = "https://hooks.example.test/lead";
    vi.stubEnv("SHADOWSPARK_LEAD_WEBHOOK_SECRET", "t".repeat(32));
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(auditRequest(JSON.stringify(validLead)));
    expect(await res.json()).toMatchObject({ mode: "saved" });
    const sent = fetchMock.mock.calls[0][1];
    expect(sent.headers["X-ShadowSpark-Signature"]).toEqual(
      createHmac("sha256", "t".repeat(32)).update(sent.body).digest("hex"),
    );
    expect(fetchMock).toHaveBeenCalledWith("https://hooks.example.test/lead", expect.objectContaining({ method: "POST" }));
  });

  it("ignores a plain-http webhook in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    process.env.SHADOWSPARK_LEAD_WEBHOOK_URL = "http://hooks.example.test/lead";
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(auditRequest(JSON.stringify(validLead)));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

it("reports only local storage when forwarding fails", async () => {
  rateLimitMock.mockResolvedValue({ success: true, headers: {} });
  leadFindUnique.mockResolvedValue(null);
  leadCreate.mockResolvedValue({ id: "fixture" });
  vi.stubEnv("SHADOWSPARK_LEAD_WEBHOOK_URL", "https://inbox.test/api/leads");
  vi.stubEnv("SHADOWSPARK_LEAD_WEBHOOK_SECRET", "x".repeat(32));
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
  try {
    const result = await POST(auditRequest(JSON.stringify(validLead)));
    expect(await result.json()).toMatchObject({ mode: "saved", message: "Thanks. Your audit request has been saved." });
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
