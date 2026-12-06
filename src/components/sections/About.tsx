import Link from "next/link";
import { Target, Lightbulb, TrendingUp, MapPin, ExternalLink } from "lucide-react";
import { company } from "@/lib/company";

const missionPoints = [
  {
    icon: Target,
    title: "The Bottleneck",
    stat: "Pilot program",
    body: "Spreadsheets, disconnected WhatsApp chats, manual BVN/NIN follow-ups, and compliance evidence chasing slow lending operations.",
  },
  {
    icon: Lightbulb,
    title: "The Workflow",
    stat: "Structured sandbox",
    body: "Unify WhatsApp loan intake, KYC checks, double-entry Naira ledgers, and operator-approved recovery nudges in 4 weeks.",
  },
  {
    icon: TrendingUp,
    title: "The Outcome",
    stat: "Week-4 sign-off",
    body: "Exit with a working WhatsApp intake prototype, reconciled ledger export, and NDPA consent audit log verified against your baseline.",
  },
];

export function About() {
  const initials = company.founder.name
    .split(" ")
    .map((part) => part[0])
    .join("");

  return (
    <section id="about" className="bg-slate-950 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-amber-500">
              Our Mission &amp; Team
            </span>
            <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
              Built for African Fintech Scale
            </h2>
            <p className="mt-6 text-base leading-relaxed text-slate-400 sm:text-lg">
              ShadowSpark eliminates manual handoffs across spreadsheets, WhatsApp threads,
              identity checks, and payment recovery—giving Nigerian lenders operator-reviewed
              automation they can audit end to end.
            </p>

            {/* Built by / Founder Credibility */}
            <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-900 p-6">
              <div className="flex items-start gap-4">
                <div
                  aria-hidden="true"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-lg font-extrabold text-amber-400"
                >
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
                    Built by
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-white">
                    {company.founder.name}
                  </h3>
                  <p className="text-sm font-medium text-emerald-400">
                    {company.founder.role} · {company.founder.focus}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                    {company.founder.bio}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-amber-400" />
                      {company.city}
                    </span>
                    <a
                      href={company.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-amber-400 hover:text-amber-300"
                    >
                      LinkedIn
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>
                    <Link
                      href="/contact"
                      className="font-semibold text-slate-200 underline underline-offset-4 hover:text-white"
                    >
                      Direct contact
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            {missionPoints.map((point) => (
              <div
                key={point.title}
                className="rounded-2xl border border-slate-700 bg-slate-900 p-6 transition-colors hover:border-slate-600 hover:bg-slate-800"
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-lg bg-amber-500/10 p-3">
                    <point.icon className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                      {point.title}
                    </p>
                    <p className="mt-1 text-lg font-bold text-white">{point.stat}</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {point.body}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
