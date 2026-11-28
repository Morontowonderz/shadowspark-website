import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ProductCard } from "@/components/products/ProductCard";
import { featuredProducts, products } from "@/lib/products";

/** Home-page section introducing ShadowSpark's own products. */
export function ProductsShowcase() {
  const featured = featuredProducts();

  return (
    <section
      id="products"
      aria-labelledby="products-showcase-title"
      className="relative border-y border-white/5 bg-[#0B1B2B] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#FF6F3C]">
              Our products
            </p>
            <h2
              id="products-showcase-title"
              className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl"
            >
              More than one product. One standard of engineering.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Beyond fintech workflow pilots, ShadowSpark builds and runs its
              own products in property, AI automation and logistics.
            </p>
          </div>
          <Link
            href="/products"
            data-analytics="home-products-all"
            className="inline-flex flex-none items-center gap-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:border-[#FF6F3C] hover:text-[#FF6F3C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B2B] motion-reduce:transition-none"
          >
            All {products.length} products
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {featured.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
