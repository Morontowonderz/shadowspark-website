"use client";

import { useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Plug, ShieldCheck, Rocket, ArrowRight, Clock, Users, FileCheck2 } from "lucide-react";
import { trackMetaEvent } from "@/components/meta-events";

const steps = [
  {
    icon: Plug,
    phase: "Week 1",
    title: "Connect",
    description:
      "Configure isolated sandbox, WhatsApp Business webhook, and BVN/NIN verification boundaries.",
  },
  {
    icon: ShieldCheck,
    phase: "Weeks 2–3",
    title: "Verify",
    description:
      "Run end-to-end WhatsApp loan intake, document OCR, and operator-reviewed recovery drafts.",
  },
  {
    icon: Rocket,
    phase: "Week 4",
    title: "Deploy & Sign-Off",
    description:
      "Complete Naira ledger reconciliation, export NDPA consent audit logs, and review rollout criteria.",
  },
];

const pilotScopeItems = [
  {
    icon: Clock,
    label: "Fixed Duration",
    value: "4 weeks",
    detail: "Week 1 setup, Weeks 2–3 live WhatsApp test, Week 4 ledger reconciliation & audit.",
  },
  {
    icon: Users,
    label: "Your Team Effort",
    value: "1 Ops Lead + 1 Engineer",
    detail: "Approx. 2 hours/week for webhook access, review sign-offs, and Week 4 evaluation.",
  },
  {
    icon: FileCheck2,
    label: "Exit Deliverables",
    value: "3 Production Artifacts",
    detail: "Working WhatsApp intake prototype, reconciled Naira ledger export, and NDPA consent audit log.",
  },
];

export function SovereignPipeline() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });

  useEffect(() => {
    if (isInView) {
      trackMetaEvent("PipelineStepView", { location: "home_page" });
    }
  }, [isInView]);

  return (
    <section ref={ref} id="pipeline" className="border-y border-slate-800 bg-slate-950 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-500">
            Deployment Flow
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
            4-Week Structured Pilot Flow
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-400">
            A fixed-scope sandbox designed for Nigerian microfinance banks and digital
            lenders—clear milestones from day one to sign-off.
          </p>
        </div>

        <div className="relative">
          {/* Connector line - hidden on mobile */}
          <div className="absolute left-0 right-0 top-16 hidden h-0.5 bg-slate-800 lg:block" />

          <div className="grid gap-8 lg:grid-cols-3">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.15 }}
                className="relative"
              >
                <div className="flex flex-col items-center text-center">
                  <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/10 text-amber-500 shadow-lg shadow-amber-500/5">
                    <step.icon className="h-7 w-7" />
                  </div>
                  <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-amber-400">
                    <span>{index + 1}.</span>
                    <span>{step.phase}</span>
                  </div>
                  <h3 className="mt-4 text-xl font-semibold text-white">{step.title}</h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-400">
                    {step.description}
                  </p>
                </div>

                {index < steps.length - 1 && (
                  <div className="flex justify-center py-6 lg:hidden">
                    <ArrowRight className="h-5 w-5 rotate-90 text-slate-700" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Pilot Scope at a Glance */}
        <div
          id="pilot-scope"
          className="mt-14 rounded-2xl border border-amber-500/20 bg-slate-900/90 p-6 sm:p-8"
        >
          <div className="mb-6 flex flex-col justify-between gap-2 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
                Pilot Scope at a Glance
              </p>
              <h3 className="mt-1 text-lg font-bold text-white">
                What Your Team Commits &amp; What You Walk Away With
              </h3>
            </div>
            <span className="inline-flex w-fit items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
              Sandbox Ready
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {pilotScopeItems.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-5"
              >
                <div className="flex items-center gap-2.5 text-amber-400">
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    {item.label}
                  </span>
                </div>
                <p className="mt-2 text-lg font-bold text-white">{item.value}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
