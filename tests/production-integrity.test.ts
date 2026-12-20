import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/sync-leads/route";
import { releaseRevision } from "@/lib/release-revision";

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

it("returns a full commit hash and rejects other deployment metadata", () => {
  vi.stubEnv("RAILWAY_GIT_COMMIT_SHA", "a".repeat(40));
  expect(releaseRevision()).toBe("a".repeat(40));
  vi.stubEnv("RAILWAY_GIT_COMMIT_SHA", "untrusted text");
  expect(releaseRevision()).toBeNull();
});
