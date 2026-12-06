import Link from "next/link";
import { MessageSquare, ShieldCheck, ScrollText, Bot, ArrowRight } from "lucide-react";

type Solution = {
  icon: typeof MessageSquare;
  eyebrow: string;
  title: string;
  description: string;
  cta: string;
  href: string;
};

const solutions: Solution[] = [
  {
    icon: MessageSquare,
    eyebrow: "Loan Intake",
    title: "WhatsApp Workflow Prototype",
    description:
      "Capture complete loan applications, document uploads, e-signatures, and NDPA consent directly inside WhatsApp without app downloads.",
    cta: "See How It Works",
    href: "/demo#simulator",
  },
  {
    icon: ShieldCheck,
    eyebrow: "Identity Verification",
    title: "Operator-Reviewed Verification",
    description:
      "Coordinate BVN and NIN checks, document OCR, review outcomes, and auditable credit-officer decisions in one pipeline.",
    cta: "Explore KYC Pipeline",
    href: "/demo#loan-officer-dashboard",
  },
  {
    icon: ScrollText,
    eyebrow: "Compliance Architecture",
    title: "Regulation-Aware Architecture",
    description:
      "Architected to support CBN KYC tiers, NDPA consent logging, and immutable double-entry ledger evidence ready for audit.",
    cta: "View Compliance Docs",
    href: "/security",
  },
  {
    icon: Bot,
    eyebrow: "AI-Assisted Recovery",
    title: "Operator-Reviewed Recovery",
    description:
      "AI drafts polite WhatsApp or SMS repayment reminders while your Credit Officer reviews and approves every escalation.",
    cta: "See Recovery Flow",
    href: "/#compliance",
  },
];

export function FintechSolutions() {
  return (
    <section id="solutions" className="border-y border-slate-800 bg-slate-950 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-500">
            The Fintech OS
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
            Four Integrated Modules. One Pilot Scope.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-400">
            See how WhatsApp intake, BVN/NIN identity checks, compliance controls, and
            operator-reviewed recovery work together in a 4-week pilot.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {solutions.map((solution) => (
            <div
              key={solution.title}
              className="group rounded-xl border border-slate-700 bg-slate-900 p-6 transition-colors hover:border-slate-600 hover:bg-slate-800 sm:p-8"
            >
              <div className="mb-5 inline-flex rounded-lg bg-amber-500/10 p-3">
                <solution.icon className="h-6 w-6 text-amber-500" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
                {solution.eyebrow}
              </p>
              <h3 className="mt-2 text-xl font-semibold text-slate-100">{solution.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                {solution.description}
              </p>
              <Link
                href={solution.href}
                data-analytics={`solution-${solution.eyebrow.toLowerCase().replaceAll(" ", "-")}`}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 transition-colors hover:text-amber-300"
              >
                {solution.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
