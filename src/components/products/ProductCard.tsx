import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ProductStatusBadge } from "@/components/products/ProductStatusBadge";
import type { Product } from "@/lib/products";

/** Catalogue card linking to a product's detail page. */
export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      data-analytics={`product-card-${product.slug}`}
      className="group relative flex h-full flex-col rounded-2xl border border-white/10 bg-[#0B1B2B]/60 p-6 transition-colors hover:border-[#FF6F3C]/50 hover:bg-[#0B1B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 motion-reduce:transition-none"
    >
      <div className="flex items-start justify-between gap-4">
        <ProductStatusBadge status={product.status} />
        <ArrowUpRight
          aria-hidden="true"
          className="h-5 w-5 text-slate-500 transition-colors group-hover:text-[#FF6F3C]"
        />
      </div>
      <h3 className="mt-5 text-xl font-bold tracking-tight text-white">
        {product.name}
      </h3>
      <p className="mt-2 text-sm font-medium text-slate-200">
        {product.tagline}
      </p>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-400">
        {product.summary}
      </p>
      <ul
        className="mt-6 flex flex-wrap gap-2"
        aria-label={`${product.name} platforms`}
      >
        {product.platforms.map((platform) => (
          <li
            key={platform}
            className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-400"
          >
            {platform}
          </li>
        ))}
      </ul>
    </Link>
  );
}
