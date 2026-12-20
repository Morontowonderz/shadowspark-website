import { describe, expect, it } from "vitest";

import { mapAuditLeadToHubSpot } from "../src/lib/revops-eval/hubspot-audit-lead-bridge";

describe("HubSpot audit-lead attribution bridge", () => {
  it("maps Nigerian local phone numbers, niche, form, and UTM metadata deterministically", () => {
    const mapped = mapAuditLeadToHubSpot({
      source: "audit_modal",
      niche: "automotive",
      contactName: "Chinedu Okafor",
      phoneOrWhatsapp: "0803 887 8918",
      businessName: "Lekki Auto Diagnostics",
      email: "Owner@LekkiAuto.NG",
      monthlyLeadsEstimate: "150/mo",
      notes: "Interested in WhatsApp bay-booking automation",
      leadSource: "revenue-concierge-audit",
      submittedAt: "2026-12-19T19:45:00Z",
      utm: { source: "linkedin", medium: "organic", campaign: "pilot-q4" },
    });

    expect(mapped.contactProperties.phone).toBe("+2348038878918");
    expect(mapped.contactProperties.email).toBe("owner@lekkiauto.ng");
    expect(mapped.contactProperties.firstname).toBe("Chinedu");
    expect(mapped.contactProperties.lastname).toBe("Okafor");
    expect(mapped.contactProperties.company).toBe("Lekki Auto Diagnostics");
    expect(mapped.dealProperties.dealname).toBe(
      "Revenue Audit — Lekki Auto Diagnostics (automotive)",
    );
    expect(mapped.dealProperties.description).toContain(
      "UTM: source=linkedin | medium=organic | campaign=pilot-q4",
    );
    expect(mapped.idempotencyKey).toBe(
      "revenue-concierge-audit:+2348038878918:automotive:2026-12-19",
    );
  });
});
