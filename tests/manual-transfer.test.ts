import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const { auth, tx, transaction } = vi.hoisted(() => ({
  auth: vi.fn(),
  tx: {
    lead: { findUnique: vi.fn(), update: vi.fn() },
    payment: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    demo: { update: vi.fn() },
    systemEvent: { create: vi.fn(), findFirst: vi.fn() },
  },
  transaction: vi.fn(),
}));
vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: transaction } }));

import { POST } from "@/app/api/operator/manual-transfer/[leadId]/route";
const call = (body: unknown, headers: Record<string, string> = {}) => POST(new Request("http://localhost/api/operator/manual-transfer/lead-1", {
  method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
}), { params: Promise.resolve({ leadId: "lead-1" }) });
const issue = { action: "issue", amountNgn: "1500.25" };
const verify = { action: "confirm", paymentId: "p-1", receivedNgn: "1500.25", bankReference: "TESTBANK123", verified: true };
const pending = { id: "p-1", leadId: "lead-1", status: "manual_pending", reference: "manual-test", amount: 150025 };

describe("manual transfer operator route", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.mockResolvedValue({ user: { id: "admin-test", role: "admin" } });
    transaction.mockImplementation(async (fn) => fn(tx));
    vi.stubEnv("MANUAL_TRANSFER_BANK_NAME", "Synthetic Bank");
    vi.stubEnv("MANUAL_TRANSFER_ACCOUNT_NAME", "Synthetic Company");
    vi.stubEnv("MANUAL_TRANSFER_ACCOUNT_NUMBER", "0000000000");
    tx.lead.findUnique.mockResolvedValue({ id: "lead-1", status: "NEW", paymentRef: null, payments: [], demo: null, demoApproved: false });
    tx.payment.create.mockImplementation(async ({ data }) => ({ id: "p-1", ...data }));
    tx.payment.updateMany.mockResolvedValue({ count: 1 });
  });
  afterEach(() => vi.unstubAllEnvs());

  it("requires a concrete admin identity before any database write", async () => {
    for (const user of [null, { id: "customer", role: "user" }, { role: "admin" }]) {
      auth.mockResolvedValueOnce({ user });
      expect((await call(issue)).status).toBe(401);
    }
    expect(transaction).not.toHaveBeenCalled();
  });
  it("rejects cross-site requests, invalid amounts and unverified confirmation", async () => {
    expect((await call(issue, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    for (const amountNgn of ["0", "-100", "1.001", "1e3", "99999999", 1500]) {
      expect((await call({ ...issue, amountNgn })).status).toBe(400);
    }
    expect((await call({ ...verify, verified: false })).status).toBe(400);
    expect(transaction).not.toHaveBeenCalled();
  });
  it("does not issue instructions unless an account is configured", async () => {
    vi.stubEnv("MANUAL_TRANSFER_ACCOUNT_NUMBER", "");
    expect((await call(issue)).status).toBe(503);
    expect(transaction).not.toHaveBeenCalled();
  });
  it("issues distinct pending instructions, without approving the lead or demo", async () => {
    const response = await call(issue);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toMatchObject({ paymentId: "p-1", accountNumber: "0000000000", amountKobo: 150025 });
    expect(data.reference).toMatch(/^manual-/);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(tx.payment.create).toHaveBeenCalledWith({ data: { leadId: "lead-1", reference: data.reference, amount: 150025, status: "manual_pending" } });
    expect(tx.lead.update).toHaveBeenCalledWith({ where: { id: "lead-1" }, data: { paymentRef: data.reference, status: "MANUAL_TRANSFER_PENDING" } });
    expect(tx.demo.update).not.toHaveBeenCalled();
    expect(transaction.mock.calls[0][1]).toEqual({ isolationLevel: "Serializable" });
    expect(JSON.stringify(tx.systemEvent.create.mock.calls)).not.toContain("0000000000");
  });
  it("rejects retrieval if a pending request's account fingerprint or amount changed", async () => {
    tx.lead.findUnique.mockResolvedValue({ id: "lead-1", status: "MANUAL_TRANSFER_PENDING", paymentRef: pending.reference, payments: [pending], demo: null });
    tx.systemEvent.findFirst.mockResolvedValue({ metadata: { accountFingerprint: "different-account-fingerprint" } });
    expect((await call(issue)).status).toBe(409);
    expect(tx.payment.create).not.toHaveBeenCalled();
  });
  it("rejects conflicting existing payment requests", async () => {
    tx.lead.findUnique.mockResolvedValueOnce({ id: "lead-1", status: "NEW", paymentRef: "other-reference", payments: [], demo: null });
    expect((await call(issue)).status).toBe(409);
    expect(tx.payment.create).not.toHaveBeenCalled();
  });
  function setupConfirmation(demo: unknown = null) {
    tx.lead.findUnique.mockResolvedValue({ id: "lead-1", status: "MANUAL_TRANSFER_PENDING", paymentRef: pending.reference, demoApproved: false, demo });
    tx.payment.findUnique.mockResolvedValueOnce(pending).mockResolvedValueOnce(null);
  }
  it("rejects a mismatching amount or another lead's payment", async () => {
    setupConfirmation();
    expect((await call({ ...verify, receivedNgn: "1500.00" })).status).toBe(409);
    tx.payment.findUnique.mockReset().mockResolvedValueOnce({ ...pending, leadId: "other-lead" });
    expect((await call(verify)).status).toBe(404);
    expect(tx.payment.updateMany).not.toHaveBeenCalled();
  });
  it("rejects reusing a bank statement reference", async () => {
    setupConfirmation();
    tx.payment.findUnique.mockReset().mockResolvedValueOnce(pending).mockResolvedValueOnce({ id: "other-payment" });
    expect((await call(verify)).status).toBe(409);
    expect(tx.lead.update).not.toHaveBeenCalled();
  });
  it("records exactly the reconciled amount and only activates a persisted demo", async () => {
    setupConfirmation({ id: "demo-1", slug: "existing-demo", approved: false });
    const response = await call(verify);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ paid: true, demoSlug: "existing-demo", alreadyConfirmed: false });
    const updated = tx.payment.updateMany.mock.calls[0][0];
    expect(updated.data.status).toBe("success");
    expect(updated.data.reference).toMatch(/^manual-settled-[a-f0-9]{64}$/);
    expect(tx.demo.update).toHaveBeenCalledWith({ where: { id: "demo-1" }, data: { approved: true } });
    expect(tx.systemEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: "MANUAL_TRANSFER_CONFIRMED", metadata: expect.objectContaining({ actorId: "admin-test", amountKobo: 150025 }) }) }));
  });
  it("leaves a missing demo unprovisioned after receipt confirmation", async () => {
    setupConfirmation();
    expect(await (await call(verify)).json()).toEqual({ paid: true, demoSlug: null, alreadyConfirmed: false });
    expect(tx.demo.update).not.toHaveBeenCalled();
    expect(tx.lead.update.mock.calls[0][0].data.demoApproved).toBe(false);
  });
  it("returns the existing confirmation on an exact reconciliation retry without writing again", async () => {
    setupConfirmation({ id: "demo-1", slug: "existing-demo", approved: false });
    expect((await call(verify)).status).toBe(200);
    const settledReference = tx.payment.updateMany.mock.calls[0][0].data.reference;
    tx.lead.findUnique.mockResolvedValue({ id: "lead-1", status: "PAID", paymentRef: settledReference, demoApproved: true, demo: { slug: "existing-demo", approved: true } });
    tx.payment.findUnique.mockResolvedValueOnce({ ...pending, status: "success", reference: settledReference });
    expect(await (await call(verify)).json()).toEqual({ paid: true, demoSlug: "existing-demo", alreadyConfirmed: true });
    expect(tx.payment.updateMany).toHaveBeenCalledTimes(1);
  });
  it("reports concurrent duplicate reconciliation as a conflict", async () => {
    transaction.mockRejectedValueOnce({ code: "P2002" });
    expect((await call(verify)).status).toBe(409);
  });
});
