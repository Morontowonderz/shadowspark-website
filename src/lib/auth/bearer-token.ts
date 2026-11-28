import { createHash, timingSafeEqual } from "crypto";

/**
 * Fail-closed check of an `Authorization: Bearer <token>` header against a
 * shared secret from the environment.
 *
 * Returns false when the secret is unset or blank, so a missing env var can
 * never be matched by the literal header `Bearer undefined` (or `Bearer `).
 * When the secret is set, the comparison is against its exact value
 * (constant-time on SHA-256 digests, so token length does not leak).
 */
export function hasValidBearerToken(
  authorizationHeader: string | null | undefined,
  expectedSecret: string | null | undefined,
): boolean {
  if (typeof expectedSecret !== "string" || expectedSecret.trim() === "") {
    return false;
  }
  if (typeof authorizationHeader !== "string" || !authorizationHeader.startsWith("Bearer ")) {
    return false;
  }

  const provided = authorizationHeader.slice("Bearer ".length);
  const providedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(expectedSecret).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}
