/** Keep the legacy processor code available without initiating new online payments by default. */
export function legacyPaystackEnabled(): boolean {
  return process.env.SHADOWSPARK_ENABLE_LEGACY_PAYSTACK === "true";
}
