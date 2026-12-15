"use client";

import { gaEvent } from "@/components/google-analytics";
import { trackMetaEvent, trackMetaLead } from "@/components/meta-events";

export type ConciergeAnalyticsEventName =
  | "concierge_niche_selected"
  | "concierge_step_selected"
  | "concierge_message_sent"
  | "concierge_thread_reset"
  | "concierge_theme_toggled"
  | "concierge_audit_modal_opened"
  | "concierge_audit_submitted"
  | "concierge_whatsapp_cta_clicked";

/** Event properties. Never put names, phone numbers, emails or message text here. */
export interface ConciergeAnalyticsPayload {
  domain: string;
  niche: string;
  step?: number;
  mode?: string;
}

export type ConciergeAnalyticsCallback = (
  eventName: ConciergeAnalyticsEventName,
  payload: ConciergeAnalyticsPayload,
) => void;

/**
 * Sends concierge demo events through the site's existing GA4 and Meta helpers.
 * Audit submissions count as a Meta Lead; WhatsApp clicks reuse the site's
 * whatsapp_click GA event name so they show up next to the other WhatsApp CTAs.
 */
export function trackConciergeEvent(
  eventName: ConciergeAnalyticsEventName,
  payload: ConciergeAnalyticsPayload,
  customCallback?: ConciergeAnalyticsCallback,
): void {
  try {
    customCallback?.(eventName, payload);
  } catch {
    // Consumer callbacks must not break the demo.
  }

  const params: Record<string, string | number> = { niche: payload.niche, location: "home_concierge" };
  if (payload.step !== undefined) params.step = payload.step;
  if (payload.mode) params.mode = payload.mode;

  try {
    gaEvent(eventName, params);
    if (eventName === "concierge_whatsapp_cta_clicked") {
      gaEvent("whatsapp_click", { location: "home_concierge" });
      trackMetaEvent("ConciergeWhatsAppClick", { location: "home_concierge", niche: payload.niche });
    }
    if (eventName === "concierge_audit_submitted" && payload.mode === "saved") {
      trackMetaLead({ location: "home_concierge", source: "revenue_concierge", niche: payload.niche });
    }
  } catch {
    // Analytics must never break the demo.
  }
}
