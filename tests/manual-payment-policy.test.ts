import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { prisma, enqueuePaymentNudge } = vi.hoisted(() => ({ prisma: { payment: { create: vi.fn() }, lead: { findUnique: vi.fn() }, demo: { findMany: vi.fn() } }, enqueuePaymentNudge: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/whatsapp/nudge-queue", () => ({ enqueuePaymentNudge }));
import { POST as initialize } from "@/app/api/paystack/initialize/route";
import { POST as demoInitialize } from "@/app/api/leads/[id]/initialize-demo-payment/route";
import { GET as cron } from "@/app/api/cron/nudge-demo-payments/route";
import { verifyPayment } from "@/app/actions/checkout-actions";
import { legacyPaystackEnabled } from "@/lib/payment-method";

describe("manual payment policy", () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => vi.unstubAllEnvs());
  it("uses manual transfer by default; the retained legacy integration requires explicit opt-in", () => {
    for (const value of [undefined, "false", "1", "TRUE"]) {
      vi.stubEnv("SHADOWSPARK_ENABLE_LEGACY_PAYSTACK", value);
      expect(legacyPaystackEnabled()).toBe(false);
    }
    vi.stubEnv("SHADOWSPARK_ENABLE_LEGACY_PAYSTACK", "true");
    expect(legacyPaystackEnabled()).toBe(true);
  });
  it("blocks both online payment initializers before DB or processor work", async () => {
    vi.stubEnv("SHADOWSPARK_ENABLE_LEGACY_PAYSTACK", "false");
    expect((await initialize(new Request("http://localhost/api/paystack/initialize", { method: "POST" }))).status).toBe(410);
    expect((await demoInitialize(new NextRequest("http://localhost/api/leads/testing/initialize-demo-payment", { method: "POST" }), { params: Promise.resolve({ id: "testing" }) })).status).toBe(410);
    expect(prisma.payment.create).not.toHaveBeenCalled();
    expect(prisma.lead.findUnique).not.toHaveBeenCalled();
    expect(await verifyPayment("testing", "synthetic-reference")).toMatchObject({ success: false });
  });
  it("skips authorized automatic legacy nudge runs without enqueueing payments", async () => {
    vi.stubEnv("SHADOWSPARK_ENABLE_LEGACY_PAYSTACK", "false");
    vi.stubEnv("CRON_SECRET", "synthetic-test");
    const response = await cron(new Request("http://localhost/api/cron/nudge-demo-payments", { headers: { Authorization: "Bearer synthetic-test" } }));
    expect(await response.json()).toEqual({ skipped: true, reason: "manual_transfer_only" });
    expect(prisma.demo.findMany).not.toHaveBeenCalled();
    expect(enqueuePaymentNudge).not.toHaveBeenCalled();
  });
});
