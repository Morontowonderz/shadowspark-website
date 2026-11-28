import type { Metadata } from "next";

/**
 * Marketing section base metadata.
 * Individual pages can override these values via their own metadata exports.
 */
export const metadata: Metadata = {
  title: {
    default: "ShadowSpark Technologies — Software and AI products from Nigeria",
    template: "%s | ShadowSpark",
  },
  description:
    "ShadowSpark Technologies builds software and applied-AI products from Nigeria.",
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
