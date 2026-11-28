import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ProductCard } from "@/components/products/ProductCard";
import { ProductStatusBadge } from "@/components/products/ProductStatusBadge";
import { productStatuses, products, productsByCategory } from "@/lib/products";
import { marketingMetadata } from "@/lib/seo";

export const metadata: Metadata = marketingMetadata(
  "/products",
  "Products",
  "Products built by ShadowSpark Technologies: Lodgist, ChatForge, ShadowSpark Delivery, Compliance Review, ThriftySales and more.",
);

const principles = [
  {
    title: "Evidence before assumptions",
    body: "Every status on this page says where a product really is: live, in pilot, in development or still an experiment.",
  },
  {
    title: "Build, test, verify",
    body: "We test what we ship, and most products run on sample data first so they can be shown before real accounts are connected.",
  },
  {
    title: "Built for Nigeria",
    body: "Naira pricing, Paystack, WhatsApp and Pidgin where customers expect them, not bolted on later.",
  },
  {
    title: "Security by design",
    body: "Read-only defaults, human hand-off for important decisions and clear limits on what data a product may touch.",
  },
];

/**
 * Product catalogue for ShadowSpark Technologies.
 *
 * RootPageFrame owns this route's corporate landmarks (header, main, footer).
 */
export default function ProductsPage() {
  const groups = productsByCategory();

  return (
    <div className="min-h-screen bg-slate-950">
      <section className="relative overflow-hidden border-b border-white/5 bg-[#0B1B2B] py-20 sm:py-28">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#FF6F3C]/10 blur-[140px]" />
          <div className="absolute bottom-0 right-0 h-[360px] w-[360px] rounded-full bg-[#1ABC9C]/10 blur-[120px]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#FF6F3C]">
            Products
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Software we build and run, made for how Nigeria works.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            ShadowSpark Technologies builds its own products across property, AI
            automation, logistics and consumer apps. Here are {products.length}{" "}
            of them, with an honest status for each.
          </p>
          <div
            className="mt-8 flex flex-wrap items-center gap-2"
            aria-label="Status legend"
          >
            {productStatuses.map((status) => (
              <ProductStatusBadge key={status} status={status} />
            ))}
          </div>
        </div>
      </section>

      {groups.map((group) => (
        <section
          key={group.category}
          aria-labelledby={`category-${group.category}`}
          className="border-b border-white/5 py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2
              id={`category-${group.category}`}
              className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400"
            >
              {group.category}
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          </div>
        </section>
      ))}

      <section aria-labelledby="principles" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="principles"
            className="text-3xl font-bold tracking-tight text-white"
          >
            How we build
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {principles.map((principle) => (
              <div
                key={principle.title}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-6"
              >
                <div
                  aria-hidden="true"
                  className="h-1 w-10 rounded-full bg-[#FF6F3C]"
                />
                <h3 className="mt-5 text-base font-semibold text-white">
                  {principle.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {principle.body}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#FF6F3C]/30 bg-gradient-to-r from-[#0B1B2B] to-slate-950 p-8 sm:flex-row sm:items-center">
            <div>
              <p className="text-lg font-semibold text-white">
                Want to pilot one of these, or build something like it?
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Tell us what you need and we will reply by email.
              </p>
            </div>
            <Link
              href="/contact"
              data-analytics="products-contact"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF6F3C] px-6 py-3 text-sm font-bold text-[#0B1B2B] transition-colors hover:bg-[#ff8a60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 motion-reduce:transition-none"
            >
              Talk to us
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
