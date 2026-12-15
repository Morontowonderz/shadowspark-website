/**
 * Public contact channels used by marketing CTAs.
 *
 * The WhatsApp number is the one the /demo page already links to. Keep every
 * wa.me link on the site pointing here so there is one place to change it.
 */

/** ShadowSpark sales WhatsApp number in international format, digits only. */
export const SHADOWSPARK_WHATSAPP_NUMBER = "2348038878918";

/** Builds a wa.me link to the ShadowSpark sales number, optionally prefilled. */
export function shadowsparkWhatsAppUrl(text?: string): string {
  const base = `https://wa.me/${SHADOWSPARK_WHATSAPP_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
