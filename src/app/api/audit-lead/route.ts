// Revenue Audit requests from the home page concierge demo.
// Saves to the site Lead table (same table as /api/contact). Optionally forwards
// to SHADOWSPARK_LEAD_WEBHOOK_URL. If nothing could store the lead, it tells the
// client to fall back to the prefilled WhatsApp link instead of failing.

import { createHmac } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const AUDIT_LEAD_SOURCE = "revenue-concierge-audit";
const MAX_AUDIT_BODY_BYTES = 6_000;

const blankToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const auditLeadSchema = z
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

type AuditLead = z.infer<typeof auditLeadSchema>;

/** Normalises a phone number to + and digits so repeat requests match one Lead. */
function normalisePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) return `+234${digits.slice(1)}`;
  return `+${digits}`;
}

function leadMetadata(lead: AuditLead): Prisma.InputJsonObject {
  return {
    source: AUDIT_LEAD_SOURCE,
    form: lead.source,
    niche: lead.niche,
    name: lead.contactName,
    ...(lead.businessName ? { company: lead.businessName } : {}),
    ...(lead.monthlyLeadsEstimate ? { monthlyLeadVolume: lead.monthlyLeadsEstimate } : {}),
    ...(lead.notes ? { message: lead.notes } : {}),
  };
}

function mergeMetadata(
  current: Prisma.JsonValue | null,
  incoming: Prisma.InputJsonObject,
): Prisma.InputJsonObject {
  const base: Record<string, Prisma.InputJsonValue | null> = {};
  if (current && typeof current === "object" && !Array.isArray(current)) {
    for (const [key, entry] of Object.entries(current)) {
      base[key] = entry as Prisma.InputJsonValue | null;
    }
  }
  return { ...base, ...incoming };
}

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

async function findExisting(phoneNumber: string, email?: string) {
  const byPhone = await prisma.lead.findUnique({
    where: { phoneNumber },
    select: { id: true, metadata: true },
  });
  if (byPhone || !email) return byPhone;
  return prisma.lead.findUnique({ where: { email }, select: { id: true, metadata: true } });
}

async function saveAuditLead(lead: AuditLead): Promise<{ id: string }> {
  const phoneNumber = normalisePhone(lead.phoneOrWhatsapp);
  const incoming = leadMetadata(lead);
  const lastMessage = lead.notes ?? null;

  const update = (id: string, metadata: Prisma.JsonValue | null) =>
    prisma.lead.update({
      where: { id },
      data: { lastMessage, metadata: mergeMetadata(metadata, incoming) },
      select: { id: true },
    });

  const existing = await findExisting(phoneNumber, lead.email);
  if (existing) return update(existing.id, existing.metadata);

  try {
    return await prisma.lead.create({
      data: {
        phoneNumber,
        email: lead.email ?? null,
        status: "NEW",
        intent: "revenue-audit",
        lastMessage,
        metadata: incoming,
      },
      select: { id: true },
    });
  } catch (error) {
    if (!isUniqueConflict(error)) throw error;
    const raced = await findExisting(phoneNumber, lead.email);
    if (!raced) throw error;
    return update(raced.id, raced.metadata);
  }
}

function webhookUrl(): string | null {
  const configured = process.env.SHADOWSPARK_LEAD_WEBHOOK_URL?.trim();
  if (!configured) return null;
  try {
    const url = new URL(configured);
    const allowed =
      url.protocol === "https:" || (url.protocol === "http:" && process.env.NODE_ENV !== "production");
    return allowed ? url.href : null;
  } catch {
    return null;
  }
}

async function forwardToWebhook(lead: AuditLead): Promise<boolean> {
  const url = webhookUrl();
  if (!url) {
    if (process.env.SHADOWSPARK_LEAD_WEBHOOK_URL?.trim()) {
      console.error("[audit-lead] SHADOWSPARK_LEAD_WEBHOOK_URL is invalid; not forwarding");
    }
    return false;
  }
  const key = process.env.SHADOWSPARK_LEAD_WEBHOOK_SECRET?.trim();
  if (!key || key.length < 32) return false;
  const destination = new URL(url);
  if (destination.protocol !== "https:" || destination.username || destination.password) return false;
  const body = JSON.stringify({ ...lead, leadSource: AUDIT_LEAD_SOURCE, submittedAt: new Date().toISOString() });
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
      return false;
    }
    return true;
  } catch (error) {
    console.error("[audit-lead] webhook forward failed", {
      name: error instanceof Error ? error.name : "Error",
    });
    return false;
  }
}

/**
 * Validates and stores a Revenue Audit request.
 *
 * @returns 200 { ok, mode: "saved" | "whatsapp_fallback" }, 400/413 on bad input, 429 when rate limited.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    const limit = await rateLimit(request, "audit-lead", 5, "1 m");
    if (!limit.success) {
      return Response.json({ error: "Too many requests" }, { status: 429, headers: limit.headers });
    }
  } catch {
    console.error("[audit-lead] rate-limit check failed; continuing request");
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_AUDIT_BODY_BYTES) {
    return Response.json({ error: "Request too large" }, { status: 413 });
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (new TextEncoder().encode(raw).length > MAX_AUDIT_BODY_BYTES) {
    return Response.json({ error: "Request too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = auditLeadSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  let saved = false;
  try {
    await saveAuditLead(parsed.data);
    saved = true;
  } catch (error) {
    console.error("[audit-lead] lead save failed", {
      name: error instanceof Error ? error.name : "Error",
    });
  }

  const forwarded = await forwardToWebhook(parsed.data);

  if (saved || forwarded) {
    return Response.json({
      ok: true,
      mode: "saved",
      message: "Thanks. Your audit request is in, and we'll contact you on WhatsApp or phone.",
    });
  }

  return Response.json({
    ok: true,
    mode: "whatsapp_fallback",
    message: "We couldn't save your request just now. Send it to us on WhatsApp instead.",
  });
}
