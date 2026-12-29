import { beforeEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";

const { auth, events } = vi.hoisted(() => ({
  auth: vi.fn(),
  events: { findMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
}));
vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { systemEvent: events } }));
import { GET, POST } from "@/app/api/admin/audit-deliveries/route";

const id = randomUUID();
const url = "https://site.test/api/admin/audit-deliveries";
function retry(origin = "https://site.test", body: unknown = { id }) {
  return POST(new Request(url, { method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body) }));
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  auth.mockResolvedValue({ user: { id: "operator", role: "admin" } });
});

it.each([null, { user: { id: "visitor", role: "user" } }, { user: { role: "admin" } }])(
  "denies read and retry without an identified admin %j", async session => {
    auth.mockResolvedValue(session);
    expect((await GET(new Request(url))).status).toBe(403);
    expect((await retry()).status).toBe(403);
    expect(events.findMany).not.toHaveBeenCalled();
    expect(events.findFirst).not.toHaveBeenCalled();
  });

it("rejects cross-origin retries and caller-supplied payloads", async () => {
  expect((await retry("https://other.test")).status).toBe(403);
  expect((await retry(undefined, { id, notes: "override" })).status).toBe(400);
  expect(events.findFirst).not.toHaveBeenCalled();
});

it("lists only status fields and refuses completed or missing IDs", async () => {
  events.findMany.mockResolvedValue([]);
  const response = await GET(new Request(url));
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(events.findMany.mock.calls[0][0].select).toEqual({ id: true, message: true, createdAt: true });
  events.findFirst.mockResolvedValue(null);
  expect((await retry()).status).toBe(404);
  expect(events.findFirst.mock.calls[0][0].where).toEqual({
    id, type: "audit_delivery", message: { in: ["pending", "failed", "skipped"] },
  });
});

it("retries the stored submission and only acknowledges a 204", async () => {
  events.findFirst.mockResolvedValue({ metadata: {
    source: "audit_modal", contactName: "Fixture", niche: "Test", phoneOrWhatsapp: "00000000000",
  } });
  vi.stubEnv("SHADOWSPARK_LEAD_WEBHOOK_URL", "https://inbox.test/api/leads");
  vi.stubEnv("SHADOWSPARK_LEAD_WEBHOOK_SECRET", "x".repeat(32));
  const send = vi.fn().mockResolvedValueOnce(new Response(null, { status: 200 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", send);
  expect((await retry()).status).toBe(503);
  expect((await retry()).status).toBe(204);
  expect(send.mock.calls.map(call => JSON.parse(call[1].body).eventId)).toEqual([id, id]);
});
