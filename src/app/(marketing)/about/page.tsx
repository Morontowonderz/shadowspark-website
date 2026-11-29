import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";

import { TrustSignals } from "@/components/marketing/TrustSignals";
import { Footer } from "@/components/sections/Footer";
import { Navigation } from "@/components/sections/Navigation";
import { company, practiceAreas, principles } from "@/lib/company";
import { marketingMetadata } from "@/lib/seo";

export const metadata: Metadata = marketingMetadata(
  "/about",
  "About",
  "ShadowSpark Technologies is an independent, founder-led product and technology company from Nigeria, building its own products and applied-AI systems.",
  "/hero/about-visual.png",
);

const portfolio = [
  {
    name: "Lodgist",
    line: "Property discovery, listing and management for Nigerian cities.",
    status: "Live",
  },
  {
    name: "ChatForge",
    line: "A WhatsApp AI sales rep for Nigerian businesses, in English and Pidgin.",
    status: "In development",
  },
  {
    name: "ShadowSpark Delivery",
    line: "Food, parcel, marketplace and fleet delivery products sharing one AI toolkit.",
    status: "Prototype",
  },
  {
    name: "Compliance Review",
    line: "Read-only exception briefs for compliance reviewers.",
    status: "Pilot",
  },
] as const;

/** About ShadowSpark Technologies: company, founder, portfolio and principles. */
export default function AboutPage() {
  const initials = company.founder.name
    .split(" ")
    .map((part) => part[0])
    .join("");

  return (
    <div className="min-h-screen bg-slate-950">
      <Navigation />

      <section className="relative overflow-hidden border-b border-white/5 bg-[#0B1B2B] py-20 sm:py-28">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#FF6F3C]/10 blur-[140px]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#FF6F3C]">
            About
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            A product company, built in Nigeria.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {company.summary}
          </p>
        </div>
      </section>

      <section aria-labelledby="about-what-we-do" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="about-what-we-do"
            className="text-3xl font-bold tracking-tight text-white"
          >
            What we do
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {practiceAreas.map((area) => (
              <div
                key={area.title}
                className="flex flex-col rounded-2xl border border-white/10 bg-[#0B1B2B]/60 p-6"
              >
                <div
                  aria-hidden="true"
                  className="h-1 w-10 rounded-full bg-[#FF6F3C]"
                />
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {area.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">
                  {area.body}
                </p>
                <Link
                  href={area.href}
                  className="mt-6 inline-flex items-center gap-2 rounded text-sm font-semibold text-[#FF6F3C] hover:text-[#ff8a60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C]"
                >
                  {area.cta}
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="about-founder"
        className="border-y border-white/5 bg-[#0B1B2B]/40 py-16 sm:py-20"
      >
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[auto_1fr] lg:items-center lg:px-8">
          <div
            aria-hidden="true"
            className="flex h-28 w-28 items-center justify-center rounded-2xl border border-[#FF6F3C]/30 bg-gradient-to-br from-[#FF6F3C]/20 to-[#1ABC9C]/10 text-3xl font-extrabold text-white"
          >
            {initials}
          </div>
          <div>
            <h2
              id="about-founder"
              className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400"
            >
              Founder
            </h2>
            <p className="mt-3 text-2xl font-bold text-white">
              {company.founder.name}
            </p>
            <p className="mt-1 text-sm font-medium text-[#1ABC9C]">
              {company.founder.role} · {company.founder.focus}
            </p>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
              {company.founder.bio}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="about-portfolio" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2
              id="about-portfolio"
              className="text-3xl font-bold tracking-tight text-white"
            >
              Our portfolio
            </h2>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded text-sm font-semibold text-[#FF6F3C] hover:text-[#ff8a60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C]"
            >
              All products
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <ul className="mt-8 divide-y divide-white/5 rounded-2xl border border-white/10">
            {portfolio.map((item) => (
              <li
                key={item.name}
                className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:gap-6"
              >
                <p className="w-56 flex-none font-semibold text-white">
                  {item.name}
                </p>
                <p className="flex-1 text-sm text-slate-400">{item.line}</p>
                <span className="flex-none text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
          <a
            href="https://lodgist.online"
            target="_blank"
            rel="noopener noreferrer"
            data-analytics="about-open-lodgist"
            className="mt-6 inline-flex items-center gap-2 rounded text-sm text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C]"
          >
            See Lodgist live at lodgist.online
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </section>

      <section
        aria-labelledby="about-principles"
        className="border-t border-white/5 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="about-principles"
            className="text-3xl font-bold tracking-tight text-white"
          >
            How we work
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {principles.map((principle) => (
              <div
                key={principle.title}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-6"
              >
                <h3 className="text-base font-semibold text-white">
                  {principle.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {principle.body}
                </p>
              </div>
            ))}
          </div>

          <TrustSignals className="mt-16 border-t border-white/10 pt-10" />

          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#FF6F3C]/30 bg-gradient-to-r from-[#0B1B2B] to-slate-950 p-8 sm:flex-row sm:items-center">
            <div>
              <p className="text-lg font-semibold text-white">
                Working on something similar?
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Tell us about it and we will reply by email.
              </p>
            </div>
            <Link
              href="/contact"
              data-analytics="about-contact"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF6F3C] px-6 py-3 text-sm font-bold text-[#0B1B2B] transition-colors hover:bg-[#ff8a60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6F3C] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 motion-reduce:transition-none"
            >
              Talk to us
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
