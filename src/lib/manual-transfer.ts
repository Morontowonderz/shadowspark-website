import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const MANUAL_PENDING = "manual_pending";
export const MANUAL_LEAD_STATUS = "MANUAL_TRANSFER_PENDING";

const amountSchema = z.string().trim().regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/).transform((value) => {
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}).pipe(z.number().int().min(1).max(2_147_483_647));

export const manualTransferBody = z.discriminatedUnion("action", [
  z.object({ action: z.literal("issue"), amountNgn: amountSchema }).strict(),
  z.object({ action: z.literal("confirm"), paymentId: z.string().min(1).max(100), receivedNgn: amountSchema,
    bankReference: z.string().trim().min(6).max(120).regex(/^[A-Za-z0-9_-]+$/), verified: z.literal(true) }).strict(),
]);

export class ManualTransferError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function bankDetails() {
  const bank = process.env.MANUAL_TRANSFER_BANK_NAME?.trim();
  const accountName = process.env.MANUAL_TRANSFER_ACCOUNT_NAME?.trim();
  const accountNumber = process.env.MANUAL_TRANSFER_ACCOUNT_NUMBER?.trim();
  if (!bank || !accountName || !accountNumber || !/^\d{10}$/.test(accountNumber)) {
    throw new ManualTransferError(503, "Verified transfer account has not been configured.");
  }
  return { bank, accountName, accountNumber };
}

function hash(value: string) { return createHash("sha256").update(value).digest("hex"); }

export async function issueManualTransfer(leadId: string, amount: number, actorId: string) {
  const account = bankDetails();
  const fingerprint = hash(JSON.stringify(account));
  return prisma.$transaction(async (tx) => {
    const lead = await tx.lead.findUnique({ where: { id: leadId }, include: { payments: true, demo: true } });
    if (!lead) throw new ManualTransferError(404, "Lead not found.");
    if (lead.demoApproved || lead.demo?.approved || ["PAID", "APPROVED", "REJECTED"].includes(lead.status)) {
      throw new ManualTransferError(409, "This lead cannot receive a new payment request.");
    }
    const pending = lead.payments.find((payment) => payment.status === MANUAL_PENDING && payment.reference === lead.paymentRef);
    if (pending) {
      const issued = await tx.systemEvent.findFirst({ where: { type: "MANUAL_TRANSFER_ISSUED", digest: pending.id } });
      const metadata = issued?.metadata as { accountFingerprint?: string } | null;
      if (pending.amount !== amount || metadata?.accountFingerprint !== fingerprint) {
        throw new ManualTransferError(409, "An existing request has a different amount or account. Reconcile it before making changes.");
      }
      return { paymentId: pending.id, reference: pending.reference, amountKobo: pending.amount, ...account };
    }
    if (lead.paymentRef || lead.payments.some((payment) => ["pending", MANUAL_PENDING, "success"].includes(payment.status))) {
      throw new ManualTransferError(409, "Resolve the existing payment before issuing another request.");
    }
    const reference = `manual-${randomUUID()}`;
    const payment = await tx.payment.create({ data: { leadId, reference, amount, status: MANUAL_PENDING } });
    await tx.lead.update({ where: { id: leadId }, data: { paymentRef: reference, status: MANUAL_LEAD_STATUS } });
    await tx.systemEvent.create({ data: { type: "MANUAL_TRANSFER_ISSUED", digest: payment.id,
      message: "Manual transfer instructions issued", metadata: { leadId, paymentId: payment.id, reference, amountKobo: amount, actorId, accountFingerprint: fingerprint } } });
    return { paymentId: payment.id, reference, amountKobo: amount, ...account };
  }, { isolationLevel: "Serializable" });
}

export async function confirmManualTransfer(leadId: string, paymentId: string, received: number, bankReference: string, actorId: string) {
  // A one-way, globally unique reconciliation key stops reusing a bank transfer across leads.
  const settledReference = `manual-settled-${hash(bankReference.toUpperCase())}`;
  return prisma.$transaction(async (tx) => {
    const lead = await tx.lead.findUnique({ where: { id: leadId }, include: { demo: true } });
    if (!lead) throw new ManualTransferError(404, "Lead not found.");
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.leadId !== leadId) throw new ManualTransferError(404, "Manual payment request not found.");
    if (payment.status === "success" && payment.reference === settledReference && payment.amount === received && lead.paymentRef === settledReference) {
      return { paid: true, demoSlug: lead.demo?.approved ? lead.demo.slug : null, alreadyConfirmed: true };
    }
    if (lead.status !== MANUAL_LEAD_STATUS || payment.status !== MANUAL_PENDING || !payment.reference.startsWith("manual-") || lead.paymentRef !== payment.reference || lead.demoApproved || lead.demo?.approved) {
      throw new ManualTransferError(409, "Payment is not an active manual transfer request.");
    }
    if (received !== payment.amount) throw new ManualTransferError(409, "Received amount does not match the issued amount.");
    const duplicate = await tx.payment.findUnique({ where: { reference: settledReference } });
    if (duplicate) throw new ManualTransferError(409, "This bank transaction was already reconciled.");
    const claimed = await tx.payment.updateMany({ where: { id: paymentId, leadId, status: MANUAL_PENDING, reference: payment.reference }, data: { status: "success", reference: settledReference } });
    if (claimed.count !== 1) throw new ManualTransferError(409, "Payment changed. Refresh before confirming.");
    if (lead.demo) await tx.demo.update({ where: { id: lead.demo.id }, data: { approved: true } });
    // A missing demo means payment is reconciled, not that a demo has been generated.
    await tx.lead.update({ where: { id: leadId }, data: { status: "PAID", paymentRef: settledReference, demoApproved: Boolean(lead.demo) } });
    await tx.systemEvent.create({ data: { type: "MANUAL_TRANSFER_CONFIRMED", digest: payment.id,
      message: "Operator reconciled manual bank transfer against statement", metadata: { leadId, paymentId, issuedReference: payment.reference, reconciliationReference: settledReference, amountKobo: received, actorId, demoSlug: lead.demo?.slug ?? null } } });
    return { paid: true, demoSlug: lead.demo?.slug ?? null, alreadyConfirmed: false };
  }, { isolationLevel: "Serializable" });
}
