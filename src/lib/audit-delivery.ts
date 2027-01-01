import { createHmac, randomUUID } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const AUDIT_LEAD_SOURCE = "revenue-concierge-audit";
export const outstanding = {
  type: "audit_delivery",
  message: { in: ["pending", "failed", "skipped"] },
};

const blankToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const auditLeadSchema = z
  .object({
    source: z.enum(["audit_modal", "booking_locked"]).default("audit_modal"),
    niche: z.string().trim().min(1).max(60),
    contactName: z.string().trim().min(2).max(100),
    phoneOrWhatsapp: z
      .string()
      .trim()
      .max(32)
      .regex(/^\+?[\d\s()-]{7,30}$/, "Enter a valid phone or WhatsApp number"),
    businessName: z.preprocess(blankToUndefined, z.string().trim().max(120).optional()),
    email: z.preprocess(
      blankToUndefined,
      z
        .string()
        .trim()
        .max(254)
        .email()
        .transform((value) => value.toLowerCase())
        .optional(),
    ),
    monthlyLeadsEstimate: z.preprocess(blankToUndefined, z.string().trim().max(40).optional()),
    notes: z.preprocess(blankToUndefined, z.string().trim().max(1_000).optional()),
  })
  .strict();

export type AuditLead = z.infer<typeof auditLeadSchema>;

/** Normalises a phone number to + and digits so repeat requests match one Lead. */
// Persist before any network attempt. Mutable Lead metadata can be overwritten by a second form.
export async function queueDelivery(lead: AuditLead) {
  const id = randomUUID();
  try {
    await prisma.systemEvent.create({
      data: { id, type: outstanding.type, message: "pending", metadata: lead },
    });
  } catch {
    // Preserve direct delivery when the site database is down.
    console.error("[audit-lead] delivery journal unavailable", { id });
  }
  return id;
}

export async function deliver(eventId: string, lead: AuditLead) {
  const result = await forwardToWebhook(eventId, lead);
  try {
    // A late failure must never reopen an acknowledged delivery.
    await prisma.systemEvent.updateMany({
      where: { ...outstanding, id: eventId },
      data: result === "delivered"
        ? { message: result, metadata: Prisma.DbNull }
        : { message: result },
    });
  } catch {
    console.error("[audit-lead] delivery status unavailable", { eventId });
  }
  return result === "delivered";
}

async function forwardToWebhook(eventId: string, lead: AuditLead) {
  const key = process.env.SHADOWSPARK_LEAD_WEBHOOK_SECRET?.trim();
  const url = process.env.SHADOWSPARK_LEAD_WEBHOOK_URL?.trim();
  if (!key || key.length < 32 || !url || !URL.canParse(url)) return "skipped";
  const destination = new URL(url);
  if (destination.protocol !== "https:" || destination.username || destination.password) return "skipped";
  const body = JSON.stringify({ ...lead, eventId, leadSource: AUDIT_LEAD_SOURCE, submittedAt: new Date().toISOString() });
  const signature = createHmac("sha256", key).update(body).digest("hex");
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ShadowSpark-Signature": signature },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(7_000),
    });
    if (response.status !== 204) {
      console.error("[audit-lead] webhook forward failed", { status: response.status });
      return "failed";
    }
    return "delivered";
  } catch (error) {
    console.error("[audit-lead] webhook forward failed", {
      name: error instanceof Error ? error.name : "Error",
    });
    return "failed";
  }
}
