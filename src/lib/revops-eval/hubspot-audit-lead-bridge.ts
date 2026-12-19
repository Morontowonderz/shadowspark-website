export interface AuditLeadWebhookPayload {
  readonly source: "audit_modal" | "booking_locked";
  readonly niche: string;
  readonly contactName: string;
  readonly phoneOrWhatsapp: string;
  readonly businessName?: string;
  readonly email?: string;
  readonly monthlyLeadsEstimate?: string;
  readonly notes?: string;
  readonly leadSource: "revenue-concierge-audit";
  readonly submittedAt: string;
  readonly utm?: {
    readonly source?: string;
    readonly medium?: string;
    readonly campaign?: string;
  };
}

export interface HubSpotLeadAttributionPayload {
  readonly contactProperties: Readonly<Record<string, string>>;
  readonly dealProperties: Readonly<Record<string, string>>;
  readonly idempotencyKey: string;
}

function normalizePhoneNg(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    return `+234${digits.slice(1)}`;
  }
  return `+${digits}`;
}

function splitName(fullName: string): { firstname: string; lastname: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstname: "", lastname: "" };
  if (parts.length === 1) return { firstname: parts[0], lastname: "" };
  return { firstname: parts[0], lastname: parts.slice(1).join(" ") };
}

/**
 * Pure mapper converting a /api/audit-lead webhook payload into HubSpot CRM
 * Contact + Deal attribution properties (no network I/O or PII logging).
 */
export function mapAuditLeadToHubSpot(
  payload: AuditLeadWebhookPayload,
): HubSpotLeadAttributionPayload {
  const normalizedPhone = normalizePhoneNg(payload.phoneOrWhatsapp);
  const { firstname, lastname } = splitName(payload.contactName);
  const utmSource = payload.utm?.source?.trim() || "shadowspark-website";
  const utmMedium = payload.utm?.medium?.trim() || "revenue-concierge";
  const utmCampaign = payload.utm?.campaign?.trim() || payload.niche;

  const contactProperties: Record<string, string> = {
    firstname,
    ...(lastname ? { lastname } : {}),
    phone: normalizedPhone,
    ...(payload.email ? { email: payload.email.trim().toLowerCase() } : {}),
    ...(payload.businessName ? { company: payload.businessName.trim() } : {}),
    lifecyclestage: "lead",
    hs_lead_status: "NEW",
  };

  const dealLabel = payload.businessName?.trim() || payload.contactName.trim();
  const dealProperties: Record<string, string> = {
    dealname: `Revenue Audit — ${dealLabel} (${payload.niche})`,
    description: [
      `Lead source: ${payload.leadSource} (${payload.source})`,
      `Niche: ${payload.niche}`,
      `UTM: source=${utmSource} | medium=${utmMedium} | campaign=${utmCampaign}`,
      payload.monthlyLeadsEstimate
        ? `Monthly leads estimate: ${payload.monthlyLeadsEstimate}`
        : null,
      payload.notes ? `Notes: ${payload.notes}` : null,
    ]
      .filter((line): line is string => Boolean(line))
      .join("\n"),
  };

  const idempotencyKey = `${payload.leadSource}:${normalizedPhone}:${payload.niche}:${payload.submittedAt.slice(0, 10)}`;

  return {
    contactProperties,
    dealProperties,
    idempotencyKey,
  };
}
