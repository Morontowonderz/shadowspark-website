import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("analytics without a configured measurement ID", () => {
  it("does not send page, event, or conversion hits to a placeholder ID", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", "");
    const gtag = vi.fn();
    vi.stubGlobal("window", {
      gtag,
      location: { href: "https://example.test/" },
    });
    vi.stubGlobal("document", { title: "Test page" });

    const analytics = await import("@/hooks/useAnalytics");
    analytics.trackPageView("/");
    analytics.trackEvent("button_click", "engagement");
    analytics.trackConversion("lead");

    expect(gtag).not.toHaveBeenCalled();
  });
});
