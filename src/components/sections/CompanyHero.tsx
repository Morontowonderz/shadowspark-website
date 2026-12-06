import Link from "next/link";
import { ArrowRight, Building2, Bot, Landmark, Truck } from "lucide-react";

import { LodgistCta } from "@/components/lodgist-cta";
import { TrustSignals } from "@/components/marketing/TrustSignals";
import { company } from "@/lib/company";

const areas = [
  {
    icon: Building2,
    title: "Property",
    detail: "Lodgist (live workflow workspace) · ThriftySales",
    status: "Lodgist is live",
  },
  {
    icon: Bot,
    title: "AI & automation",
    detail: "ChatForge · Compliance Review",
    status: "In development and pilot",
  },
  {
    icon: Truck,
    title: "Logistics",
    detail: "ShadowSpark Delivery",
    status: "Prototype",
  },
  {
    icon: Landmark,
    title: "Fintech pilots",
    detail: "Loan intake · identity · recovery",
    status: "Pilot program",
  },
] as const;

/** Company-level home hero: who ShadowSpark is before any single offer. */
export function CompanyHero() {
  return (
    <section className="relative overflow-hidden bg-[#0B1B2B] py-16 sm:py-20 lg:py-28">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-48 left-1/3 h-[640px] w-[640px] rounded-full bg-[#FF6F3C]/10 blur-[160px]" />
        <div className="absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-[#1ABC9C]/10 blur-[140px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-200 sm:text-xs sm:tracking-[0.2em]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#FF6F3C]"
              />
              {company.name} · {company.country}
            </p>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Software Nigerian businesses{" "}
              <span className="text-[#FF6F3C]">can trust.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              We build and operate live software products—led by{" "}
              <strong className="font-semibold text-white">Lodgist</strong>, our live
              workflow workspace—alongside applied-AI and fintech pilot infrastructure for
              Nigerian lenders.
            </p>
            <p className="mt-3 text-sm text-slate-400">
              Lodgist (<span className="text-slate-200">lodgist.online</span>) is
              ShadowSpark&apos;s live workflow workspace; explore it directly or scope a
              4-week lending pilot below.
            </p>

            <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/products"
                data-analytics="home-hero-products"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#FF6F3C] px-8 py-4 text-sm font-bold text-[#0B1B2B] transition-colors hover:bg-[#ff8a60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B2B] motion-reduce:transition-none"
              >
                Explore our products
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                data-analytics="home-hero-contact"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/15 px-8 py-4 text-sm font-bold text-white transition-colors hover:border-white/40 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B2B] motion-reduce:transition-none"
              >
                Talk to us
              </Link>
              <LodgistCta location="home_hero" />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-6 shadow-2xl backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              What we work on
            </p>
            <ul className="mt-5 divide-y divide-white/5">
              {areas.map((area) => {
                const Icon = area.icon;
                return (
                  <li key={area.title} className="flex items-center gap-4 py-4">
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-[#FF6F3C]/20 bg-[#FF6F3C]/10">
                      <Icon
                        aria-hidden="true"
                        className="h-5 w-5 text-[#FF6F3C]"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white">
                        {area.title}
                      </p>
                      <p className="truncate text-sm text-slate-400">
                        {area.detail}
                      </p>
                    </div>
                    <span className="hidden flex-none text-right text-xs text-slate-500 sm:block">
                      {area.status}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <TrustSignals className="mt-16 border-t border-white/10 pt-10" />
      </div>
    </section>
  );
}
