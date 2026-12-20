import { describe, expect, it, vi } from "vitest";

const { findUnique, fetchLatestAuditMarkdown, fetchVaultInsights } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  fetchLatestAuditMarkdown: vi.fn(),
  fetchVaultInsights: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { demo: { findUnique } } }));
vi.mock("@/lib/gcs/fetch-audit", () => ({
  fetchLatestAuditMarkdown,
  fetchVaultInsights,
  deriveVaultSignalBrief: vi.fn(),
}));
vi.mock("@/components/book-demo-button", () => ({ BookDemoButton: () => null }));
vi.mock("@/components/ui/BrowserWindow", () => ({ BrowserWindow: () => null }));
vi.mock("@/components/ui/ContextualFooter", () => ({ ContextualFooter: () => null }));
vi.mock("@/components/ui/Spotlight", () => ({ Spotlight: () => null }));
vi.mock("@/components/ui/tracing-beam", () => ({ TracingBeam: () => null }));
vi.mock("@/components/ui/vortex-background", () => ({ Vortex: () => null }));

import DemoPreviewPage from "@/app/demo/[slug]/page";

describe("demo preview page", () => {
  it("uses Next.js notFound before fetching any intelligence for an unknown demo", async () => {
    findUnique.mockResolvedValueOnce(null);
    await expect(DemoPreviewPage({ params: Promise.resolve({ slug: "missing-synthetic-demo" }) }))
      .rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
    expect(fetchLatestAuditMarkdown).not.toHaveBeenCalled();
    expect(fetchVaultInsights).not.toHaveBeenCalled();
  });
});
