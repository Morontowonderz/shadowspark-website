import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ExternalLink } from "lucide-react";

import { ProductCard } from "@/components/products/ProductCard";
import { ProductStatusBadge } from "@/components/products/ProductStatusBadge";
import { getProduct, products } from "@/lib/products";
import { marketingMetadata } from "@/lib/seo";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};

  return marketingMetadata(
    `/products/${product.slug}`,
    product.name,
    `${product.tagline} ${product.summary}`,
  );
}

/**
 * Product detail page, statically generated from the catalogue.
 *
 * RootPageFrame owns this route's corporate landmarks (header, main, footer).
 */
export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const related = products
    .filter(
      (other) =>
        other.slug !== product.slug && other.category === product.category,
    )
    .concat(
      products.filter(
        (other) =>
          other.slug !== product.slug && other.category !== product.category,
      ),
    )
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-950">
      <section className="relative overflow-hidden border-b border-white/5 bg-[#0B1B2B] py-16 sm:py-24">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div className="absolute -top-40 right-0 h-[480px] w-[480px] rounded-full bg-[#FF6F3C]/10 blur-[140px]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded text-sm text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] motion-reduce:transition-none"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            All products
          </Link>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ProductStatusBadge status={product.status} />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              {product.category}
            </span>
          </div>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {product.name}
          </h1>
          <p className="mt-4 max-w-3xl text-xl font-medium text-slate-200">
            {product.tagline}
          </p>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-400 sm:text-lg">
            {product.summary}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {product.liveUrl ? (
              <a
                href={product.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-analytics={`product-open-${product.slug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6F3C] px-6 py-3 text-sm font-bold text-[#0B1B2B] transition-colors hover:bg-[#ff8a60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B2B] motion-reduce:transition-none"
              >
                Open {product.name}
                <ExternalLink aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <Link
                href="/contact"
                data-analytics={`product-contact-${product.slug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6F3C] px-6 py-3 text-sm font-bold text-[#0B1B2B] transition-colors hover:bg-[#ff8a60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B2B] motion-reduce:transition-none"
              >
                Ask about early access
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="product-highlights" className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="lg:col-span-2">
            <h2
              id="product-highlights"
              className="text-2xl font-bold tracking-tight text-white"
            >
              What it does
            </h2>
            <ul className="mt-6 space-y-4">
              {product.highlights.map((highlight) => (
                <li key={highlight} className="flex gap-3 text-slate-300">
                  <Check
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 flex-none text-[#1ABC9C]"
                  />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>

            {product.modules && product.modules.length > 0 && (
              <div className="mt-12">
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  Products in the family
                </h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {product.modules.map((module) => (
                    <div
                      key={module.name}
                      className="rounded-2xl border border-white/10 bg-[#0B1B2B]/60 p-5"
                    >
                      <h3 className="font-semibold text-white">
                        {module.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-400">
                        {module.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside
            aria-label={`${product.name} facts`}
            className="h-fit rounded-2xl border border-white/10 bg-white/[0.02] p-6"
          >
            <dl className="space-y-6 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Status
                </dt>
                <dd className="mt-2">
                  <ProductStatusBadge status={product.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Platforms
                </dt>
                <dd className="mt-2 text-slate-300">
                  {product.platforms.join(" · ")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Built with
                </dt>
                <dd className="mt-2 flex flex-wrap gap-2">
                  {product.stack.map((item) => (
                    <span
                      key={item}
                      className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300"
                    >
                      {item}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <section
        aria-labelledby="more-products"
        className="border-t border-white/5 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="more-products"
            className="text-2xl font-bold tracking-tight text-white"
          >
            More from ShadowSpark
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((other) => (
              <ProductCard key={other.slug} product={other} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
