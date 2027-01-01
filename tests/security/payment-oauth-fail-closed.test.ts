import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";

const mocks = vi.hoisted(() => ({
  paymentCreate: vi.fn(), paymentUpdate: vi.fn(), paymentFindFirst: vi.fn(), paymentFindUnique: vi.fn(),
  leadFindUnique: vi.fn(), leadUpdate: vi.fn(), eventCreate: vi.fn(), demoFindMany: vi.fn(),
  transaction: vi.fn(), approvePayment: vi.fn(), enqueue: vi.fn(), fetch: vi.fn(),
  nextAuth: vi.fn(), auth: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: {
  payment: { create: mocks.paymentCreate, update: mocks.paymentUpdate, findFirst: mocks.paymentFindFirst, findUnique: mocks.paymentFindUnique },
  lead: { findUnique: mocks.leadFindUnique, update: mocks.leadUpdate },
  systemEvent: { create: mocks.eventCreate }, demo: { findMany: mocks.demoFindMany },
  $transaction: mocks.transaction,
} }));
vi.mock("@/lib/payment-approval", () => ({ approvePayment: mocks.approvePayment }));
vi.mock("@/lib/ledger", () => ({ LedgerService: { postTransaction: vi.fn() } }));
vi.mock("@/lib/whatsapp/nudge-queue", () => ({ enqueuePaymentNudge: mocks.enqueue }));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("next-auth", () => ({ default: mocks.nextAuth }));
vi.mock("next-auth/providers/github", () => ({ default: () => ({ id: "github" }) }));
vi.mock("next-auth/providers/google", () => ({ default: () => ({ id: "google" }) }));
vi.mock("next-auth/providers/credentials", () => ({ default: () => ({ id: "credentials" }) }));
vi.mock("@/lib/referral", () => ({ assignReferralCode: vi.fn() }));
vi.mock("@/lib/auth/credentials", () => ({ authorizeCredentials: vi.fn() }));

import { POST as initialize } from "@/app/api/paystack/initialize/route";
import { POST as demoPayment } from "@/app/api/leads/[id]/initialize-demo-payment/route";
import { GET as nudge } from "@/app/api/cron/nudge-demo-payments/route";
import { POST as legacyWebhook } from "@/app/api/paystack/webhook/route";
import { POST as webhook } from "@/app/api/webhooks/paystack/route";
import { processCheckout, getLeadForPayment, verifyPayment } from "@/app/actions/checkout-actions";
import { getPaystackBalance, initiateTransfer } from "@/lib/payments/paystack";

const request = () => new Request("https://local.test/api", {
  method: "POST", body: JSON.stringify({ email: "lead@example.test", amount: 100, leadId: "synthetic" }),
});
const params = { params: Promise.resolve({ id: "synthetic" }) };
const body = JSON.stringify({ event: "charge.success", data: {
  reference: "synthetic", amount: 100, metadata: { leadId: "synthetic" },
} });
function webhookRequest(key = "") {
  const signature = crypto.createHmac("sha512", key).update(body).digest("hex");
  return new Request("https://local.test/api", { method: "POST", body, headers: { "x-paystack-signature": signature } });
}
const cron = () => new Request("https://local.test/api", { headers: { authorization: "Bearer synthetic-cron-token" } });
function expectNoSideEffects() {
  for (const mock of [mocks.paymentCreate, mocks.paymentUpdate, mocks.leadUpdate, mocks.eventCreate,
    mocks.transaction, mocks.approvePayment, mocks.enqueue, mocks.fetch]) expect(mock).not.toHaveBeenCalled();
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.fetch);
  vi.stubEnv("CRON_SECRET", "synthetic-cron-token");
  vi.stubEnv("WHATSAPP_ENABLED", "true");
  vi.stubEnv("PAYSTACK_WEBHOOK_SECRET", "");
  mocks.auth.mockResolvedValue({ user: { id: "operator", role: "admin" } });
  mocks.paymentCreate.mockResolvedValue({ id: "pay-1", reference: "mock" });
  mocks.leadFindUnique.mockResolvedValue({ id: "synthetic", status: "demo_scheduled", demo: { config: {}, slug: "demo" } });
  mocks.demoFindMany.mockResolvedValue([{ slug: "demo", config: {}, lead: { id: "synthetic", phoneNumber: "000" } }]);
  mocks.fetch.mockResolvedValue(Response.json({ status: true, data: { reference: "provider-reference", authorization_url: "https://checkout.paystack.com/synthetic", access_code: "test" } }));
  mocks.approvePayment.mockResolvedValue({ note: "approved" });
  mocks.nextAuth.mockReturnValue({});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("payment routes fail closed before database or provider effects", () => {
  it.each([
    { flag: "false", key: "sk_test_example" },
    { flag: undefined, key: "sk_test_example" },
    { flag: "true", key: undefined },
    { flag: "true", key: "mock_example" },
    { flag: "true", key: "sk_" },
  ])("rejects disabled or unsafe credentials %j", async ({ flag, key }) => {
    vi.stubEnv("PAYMENTS_ENABLED", flag);
    vi.stubEnv("PAYSTACK_SECRET_KEY", key);
    const responses = await Promise.all([
      initialize(request()),
      demoPayment(request() as Parameters<typeof demoPayment>[0], params),
      nudge(cron()),
      legacyWebhook(webhookRequest(key ?? "")),
      webhook(webhookRequest(key ?? "")),
    ]);
    expect(responses.map((r) => r.status)).toEqual([503, 503, 503, 503, 503]);
    for (const response of responses) expect(await response.text()).not.toMatch(/authorization_url|checkout\/success|paymentUrl/i);
    expectNoSideEffects();
  });
  it("does not turn test-mode Paystack credentials into production payment acceptance", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    expect((await demoPayment(request() as Parameters<typeof demoPayment>[0], params)).status).toBe(503);
    expectNoSideEffects();
  });
  it("keeps public client-supplied amount/lead checkout unavailable even with configured Paystack", async () => {
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    expect((await initialize(request())).status).toBe(503);
    expectNoSideEffects();
  });
  it("keeps provider-backed operator route available only for a concrete admin", async () => {
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    mocks.auth.mockResolvedValueOnce(null);
    expect((await demoPayment(request() as Parameters<typeof demoPayment>[0], params)).status).toBe(401);
    expectNoSideEffects();
    const response = await demoPayment(request() as Parameters<typeof demoPayment>[0], params);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ reference: "provider-reference", is_mock: false });
    expect(mocks.paymentCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "pending", reference: "provider-reference" }) }));
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });
  it("never trusts a fabricated client reference as a paid transaction", async () => {
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    expect(await verifyPayment("synthetic", "unverified-client-ref")).toMatchObject({ success: false });
    await expect(processCheckout("synthetic", {
      termsAccepted: true, companyName: "Test Company", goal: "Demo", leadVolume: "1", painPoint: "demo", packageId: "launch",
    })).rejects.toThrow(/unavailable/i);
    await expect(getLeadForPayment("synthetic")).rejects.toThrow(/unavailable/i);
    expectNoSideEffects();
    expect(mocks.leadFindUnique).not.toHaveBeenCalled();
  });
  it("refuses payment balance/transfer calls with enabled flag but missing or malformed credentials", async () => {
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    vi.stubEnv("PAYSTACK_SECRET_KEY", "mock_invalid");
    await expect(getPaystackBalance()).rejects.toThrow(/unavailable/i);
    await expect(initiateTransfer(100, "synthetic-recipient", "test")).rejects.toThrow(/unavailable/i);
    expectNoSideEffects();
  });
  it("does not create payment nudges when WhatsApp is disabled", async () => {
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_example");
    vi.stubEnv("WHATSAPP_ENABLED", "false");
    expect((await nudge(cron())).status).toBe(503);
    expectNoSideEffects();
  });
});

describe("OAuth provider registration", () => {
  async function providerIds(flag: string | undefined, credentials: boolean) {
    vi.stubEnv("OAUTH_ENABLED", flag);
    for (const name of ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]) {
      vi.stubEnv(name, credentials ? "synthetic" : undefined);
    }
    vi.resetModules();
    await vi.importActual("@/auth");
    return mocks.nextAuth.mock.calls[0][0].providers.map((p: { id: string }) => p.id);
  }
  it.each(["false", undefined])("preserves Credentials only with OAuth flag %s", async (flag) => {
    expect(await providerIds(flag, true)).toEqual(["credentials"]);
  });
  it("excludes OAuth providers with missing credentials even when enabled", async () => {
    expect(await providerIds("true", false)).toEqual(["credentials"]);
  });
  it("registers GitHub and Google only when explicitly enabled and configured", async () => {
    expect(await providerIds("true", true)).toEqual(["github", "google", "credentials"]);
  });
});
