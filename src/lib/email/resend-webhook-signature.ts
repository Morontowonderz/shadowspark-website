import { createHmac, timingSafeEqual } from "crypto";

/** Resend signs webhooks with Svix; Svix rejects messages older/newer than 5 minutes. */
export const RESEND_WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

export type ResendWebhookHeaders = {
  id: string | null | undefined;
  timestamp: string | null | undefined;
  signature: string | null | undefined;
};

/**
 * Verifies a Resend webhook the way Resend documents it (Svix scheme):
 * - headers `svix-id`, `svix-timestamp`, `svix-signature`
 * - signed content `${svix-id}.${svix-timestamp}.${rawBody}`
 * - HMAC-SHA256 keyed with the base64 part of the `whsec_...` signing secret
 * - `svix-signature` holds one or more space-separated `v1,<base64>` entries
 * - timestamp must be within 5 minutes (replay protection)
 *
 * Returns false (never throws) for any missing secret, header or mismatch.
 */
export function verifyResendWebhook(
  payload: string,
  headers: ResendWebhookHeaders,
  secret: string | null | undefined,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  if (typeof secret !== "string" || secret.trim() === "") return false;
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;

  if (!/^\d+$/.test(timestamp)) return false;
  const sentAt = Number(timestamp);
  if (Math.abs(nowSeconds - sentAt) > RESEND_WEBHOOK_TOLERANCE_SECONDS) return false;

  const key = Buffer.from(secret.trim().replace(/^whsec_/, ""), "base64");
  if (key.length === 0) return false;

  const expected = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${payload}`)
    .digest();

  return signature.split(" ").some((entry) => {
    const [version, value] = entry.split(",", 2);
    if (version !== "v1" || !value) return false;
    const provided = Buffer.from(value, "base64");
    return provided.length === expected.length && timingSafeEqual(provided, expected);
  });
}
