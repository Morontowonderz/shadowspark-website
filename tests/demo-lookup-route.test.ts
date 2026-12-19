import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique, getLatestAudit } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  getLatestAudit: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { demo: { findUnique } } }));
vi.mock("@/lib/rag/get-audit", () => ({ getLatestAudit }));

import { GET } from "@/app/api/demo/[slug]/route";

function lookup(slug: string) {
  return GET(new Request("http://localhost/api/demo/" + slug), {
    params: Promise.resolve({ slug }),
  });
}

describe("demo lookup", () => {
  beforeEach(() => {
    findUnique.mockReset();
    getLatestAudit.mockReset();
  });

  it("returns 404 for an unknown slug without requesting audit data", async () => {
    findUnique.mockResolvedValueOnce(null);
    const response = await lookup("missing-synthetic-demo");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Demo not found" });
    expect(getLatestAudit).not.toHaveBeenCalled();
  });

  it("returns a known demo and its stored identity", async () => {
    findUnique.mockResolvedValueOnce({
      id: "real-demo-id",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      config: { plan: "growth" },
      lead: { miniAuditData: { companyName: "Test company", niche: "Test niche" } },
    });
    getLatestAudit.mockResolvedValueOnce("Synthetic audit");
    const response = await lookup("known-synthetic-demo");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: "real-demo-id", businessName: "Test company", niche: "Test niche",
      packageRecommendation: "growth", createdAt: "2026-01-01T00:00:00.000Z",
      auditMarkdown: "Synthetic audit",
    });
    expect(getLatestAudit).toHaveBeenCalledWith("known-synthetic-demo");
  });

  it("does not turn a database failure into a demo or a not-found response", async () => {
    findUnique.mockRejectedValueOnce(new Error("Synthetic database failure"));
    const response = await lookup("known-synthetic-demo");
    expect(response.status).toBe(500);
    expect(getLatestAudit).not.toHaveBeenCalled();
  });
});
