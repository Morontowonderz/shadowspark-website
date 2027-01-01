import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { payment: { findUnique } } }));
vi.mock("next/link", () => ({
  default: (props: Parameters<typeof createElement<"a">>[1]) => createElement("a", props),
}));
import CheckoutSuccessPage from "@/app/checkout/success/page";

describe("legacy checkout confirmation", () => {
  it("never presents an arbitrary or missing reference as verified or ready", async () => {
    findUnique.mockResolvedValueOnce(null);
    const html = renderToStaticMarkup(await CheckoutSuccessPage({
      searchParams: Promise.resolve({ reference: "arbitrary-client-reference" }),
    }));
    expect(html).toContain("Payment not confirmed");
    expect(html).not.toContain("Payment Verified");
    expect(html).toContain('href="/contact"');
    expect(findUnique).not.toHaveBeenCalled();
  });
});
