"use client";

import { shadowsparkWhatsAppUrl } from "@/lib/contact-channels";

export interface AuditLeadPayload {
  source: "audit_modal" | "booking_locked";
  niche: string;
  businessName?: string;
  contactName: string;
  phoneOrWhatsapp: string;
  email?: string;
  monthlyLeadsEstimate?: string;
  notes?: string;
}

export interface LeadSubmissionResult {
  ok: boolean;
  mode: "saved" | "whatsapp_fallback";
  message: string;
  whatsappUrl: string;
}

/** Prefilled WhatsApp message to the ShadowSpark sales number. */
export function buildAuditWhatsAppUrl(payload: AuditLeadPayload): string {
  const lines = [
    "Hi ShadowSpark, I tried the Revenue Concierge demo on shadowspark-tech.com and I'd like a 15-minute revenue audit.",
    `• Industry: ${payload.niche}`,
    payload.businessName ? `• Business: ${payload.businessName}` : null,
    payload.contactName ? `• Name: ${payload.contactName}` : null,
    payload.monthlyLeadsEstimate ? `• Monthly enquiries: ${payload.monthlyLeadsEstimate}` : null,
    payload.notes ? `• Notes: ${payload.notes.slice(0, 300)}` : null,
  ].filter((line): line is string => Boolean(line));
  return shadowsparkWhatsAppUrl(lines.join("\n"));
}

/**
 * Posts the audit request to /api/audit-lead. Any failure falls back to the
 * prefilled WhatsApp link so the visitor always has a way to reach us.
 */
export async function submitAuditLead(
  payload: AuditLeadPayload,
  endpoint = "/api/audit-lead",
): Promise<LeadSubmissionResult & { fieldError?: string }> {
  const whatsappUrl = buildAuditWhatsAppUrl(payload);
  const fallback: LeadSubmissionResult = {
    ok: true,
    mode: "whatsapp_fallback",
    message: "We couldn't save your request just now. Send it to us on WhatsApp instead.",
    whatsappUrl,
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => null)) as
      | { mode?: string; message?: string; error?: string }
      | null;

    if (res.status === 400 && data?.error === "Validation failed") {
      return { ...fallback, ok: false, fieldError: "Please check your name and phone number." };
    }
    if (res.ok && data?.mode === "saved") {
      return { ok: true, mode: "saved", message: data.message ?? "Thanks. Your audit request is in.", whatsappUrl };
    }
    return fallback;
  } catch {
    return fallback;
  }
}
