"use client";

import { useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Lock,
  Database,
  FileCheck,
  Server,
  ClipboardList,
  Activity,
  ShieldCheck,
  Landmark,
  Bot,
  UserCheck,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { trackMetaEvent } from "@/components/meta-events";

const badges = [
  {
    icon: Landmark,
    label: "CBN KYC Tiers",
    detail: "BVN & NIN verification boundaries",
  },
  {
    icon: FileCheck,
    label: "NDPA Consent Logging",
    detail: "Timestamped borrower consent trails",
  },
  {
    icon: ClipboardList,
    label: "Immutable Audit Ledgers",
    detail: "Double-entry Naira transaction logs",
  },
  {
    icon: Database,
    label: "AES-256 Encryption",
    detail: "Encrypted financial & identity data at rest",
  },
  {
    icon: Lock,
    label: "TLS 1.3 Transport",
    detail: "End-to-end encrypted API & webhook traffic",
  },
  {
    icon: Server,
    label: "Tenant Isolation",
    detail: "Scoped environment & ledger separation",
  },
  {
    icon: ShieldCheck,
    label: "Role-Based Access",
    detail: "Operator permissions & approval gates",
  },
  {
    icon: Activity,
    label: "Audit Export Ready",
    detail: "Structured compliance evidence logs",
  },
];

const hitlBoundarySteps = [
  {
    step: "1",
    icon: Bot,
    title: "AI Drafts Action",
    detail: "AI drafts the WhatsApp recovery nudge or summarizes a KYC exception for review.",
    badge: "Automated Draft",
  },
  {
    step: "2",
    icon: UserCheck,
    title: "Operator Approves",
    detail: "Your Credit or Compliance Officer reviews the draft and explicitly approves before send.",
    badge: "Human Sign-Off Gate",
  },
  {
    step: "3",
    icon: CheckCircle2,
    title: "System Dispatches & Logs",
    detail: "Message dispatches via WhatsApp and writes a timestamped NDPA consent & audit record.",
    badge: "Immutable Audit Log",
  },
];

export function TrustCompliance() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });

  useEffect(() => {
    if (isInView) {
      trackMetaEvent("ComplianceSectionView", { location: "home_page" });
    }
  }, [isInView]);

  return (
    <section ref={ref} id="compliance" className="bg-slate-950 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-500">
            Security &amp; Compliance
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
            Architected for Nigerian Regulatory Readiness
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-400">
            Architected to support CBN KYC tier verification, NDPA consent logging, and
            immutable double-entry Naira audit trails—with human sign-off at every
            customer-facing decision.
          </p>
        </div>

        {/* Human-in-the-Loop Boundary Flow */}
        <div
          id="hitl-boundary"
          className="mb-10 rounded-2xl border border-emerald-500/20 bg-slate-900/90 p-6 sm:p-8"
        >
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                Operator-Reviewed Automation
              </p>
              <h3 className="mt-1 text-lg font-bold text-white">
                Exact Human-in-the-Loop Approval Boundary
              </h3>
            </div>
            <span className="inline-flex w-fit items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              AI Never Sends Unapproved Messages
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {hitlBoundarySteps.map((item, idx) => (
              <div key={item.step} className="relative flex flex-col">
                <div className="flex-1 rounded-xl border border-slate-800 bg-slate-950/70 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                      <item.icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                      {item.badge}
                    </span>
                  </div>
                  <h4 className="mt-3 text-base font-semibold text-white">
                    {item.step}. {item.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                    {item.detail}
                  </p>
                </div>
                {idx < hitlBoundarySteps.length - 1 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="mx-auto my-2 h-4 w-4 rotate-90 text-emerald-500/60 lg:hidden"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {badges.map((badge, index) => (
            <motion.div
              key={badge.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="group flex items-center gap-4 rounded-xl border border-slate-700 bg-slate-900 p-4 transition-colors hover:border-amber-500/30 hover:bg-slate-800"
            >
              <div className="rounded-lg bg-emerald-500/10 p-2.5 transition-colors group-hover:bg-emerald-500/20">
                <badge.icon className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="flex-1">
                <span className="block text-sm font-semibold text-slate-200">{badge.label}</span>
                <span className="text-xs text-slate-400">{badge.detail}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
