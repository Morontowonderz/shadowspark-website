import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/sync-leads/route";
import { releaseRevision, resolveRevision } from "@/lib/release-revision";

const upsert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: { lead: { upsert } } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it.each([
  ["", "Bearer test", 401],
  ["test", "", 401],
  ["test", "Bearer wrong", 401],
  ["test", "Bearer test", 503],
] as const)("does not write synthetic leads (secret %s, auth %s)", async (secret, authorization, status) => {
  vi.stubEnv("CRON_SECRET", secret);
  const response = await GET(new Request("https://example.org/api/cron/sync-leads", {
    headers: { authorization },
  }));
  expect(response.status).toBe(status);
  expect(upsert).not.toHaveBeenCalled();
  if (status === 503) {
    expect(await response.json()).toMatchObject({ success: false, synced: 0 });
  }
});

it("validates Railway metadata in a checkout", () => {
  const placeholder = ["$Format", "%H$"].join(":");
  expect(resolveRevision(placeholder, "a".repeat(40))).toBe("a".repeat(40));
  expect(resolveRevision(placeholder, "untrusted text")).toBeNull();
  expect(resolveRevision(placeholder)).toBeNull();
});

it("uses the embedded revision before Railway metadata", () => {
  expect(resolveRevision("b".repeat(40), "a".repeat(40))).toBe("b".repeat(40));
  expect(resolveRevision("invalid", "a".repeat(40))).toBeNull();
});

it("identifies the real source in a checkout or git archive", () => {
  vi.stubEnv("RAILWAY_GIT_COMMIT_SHA", "a".repeat(40));
  const embedded = "$Format:%H$";
  expect(releaseRevision()).toBe(embedded.startsWith("$") ? "a".repeat(40) : embedded);
});

it("uses explicit AWS release metadata only as a fallback in a checkout", () => {
  const placeholder = ["$Format", "%H$"].join(":");
  const release = "c".repeat(40);
  expect(resolveRevision(placeholder, undefined, release)).toBe(release);
  expect(resolveRevision(placeholder, "invalid", release)).toBe(release);
  expect(resolveRevision(placeholder, "a".repeat(40), release)).toBe("a".repeat(40));
  expect(resolveRevision("b".repeat(40), "a".repeat(40), release)).toBe("b".repeat(40));
  expect(resolveRevision("invalid", "a".repeat(40), release)).toBeNull();
});

it.each([undefined, "", "a".repeat(39), "g".repeat(40), "c".repeat(40) + " ", "c".repeat(40) + "\n"])(
  "never exposes missing or invalid explicit release metadata (%s)",
  (release) => {
    const placeholder = ["$Format", "%H$"].join(":");
    expect(resolveRevision(placeholder, undefined, release)).toBeNull();
  },
);

it("reads RELEASE_REVISION from the runtime environment in a checkout", () => {
  vi.stubEnv("RAILWAY_GIT_COMMIT_SHA", undefined);
  vi.stubEnv("RELEASE_REVISION", "d".repeat(40));
  const embedded = "$Format:%H$";
  expect(releaseRevision()).toBe(embedded.startsWith("$") ? "d".repeat(40) : embedded);
});
