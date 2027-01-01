// Revenue Audit requests from the home page concierge demo.
// Saves to the site Lead table (same table as /api/contact). Optionally forwards
// to SHADOWSPARK_LEAD_WEBHOOK_URL. If nothing could store the lead, it tells the
// client to fall back to the prefilled WhatsApp link instead of failing.

import { auditLeadSchema, queueDelivery, deliver, type AuditLead } from "@/lib/audit-delivery";
import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const AUDIT_LEAD_SOURCE = "revenue-concierge-audit";
const MAX_AUDIT_BODY_BYTES = 6_000;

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

  const eventId = await queueDelivery(parsed.data);
  let saved = false;
  try {
    await saveAuditLead(parsed.data);
    saved = true;
  } catch (error) {
    console.error("[audit-lead] lead save failed", {
      name: error instanceof Error ? error.name : "Error",
    });
  }

  const forwarded = await deliver(eventId, parsed.data);

  if (saved || forwarded) {
    return Response.json({
      ok: true,
      mode: "saved",
      message: "Thanks. Your audit request has been saved.",
    });
  }

  return Response.json({
    ok: true,
    mode: "whatsapp_fallback",
    message: "We couldn't save your request just now. Send it to us on WhatsApp instead.",
  });
}
