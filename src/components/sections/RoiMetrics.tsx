"use client";

import { ArrowRight } from "lucide-react";
import { BookDemoButton } from "@/components/book-demo-button";

type Metric = {
  value: string;
  label: string;
  body: string;
  source: string;
};

const metrics: Metric[] = [
  {
    value: "65%",
    label: "Target Processing Reduction",
    body: "Benchmark reduction in manual loan intake handoffs measured against baseline spreadsheets.",
    source: "Pilot KPI benchmark",
  },
  {
    value: "41.2%",
    label: "Automated Triage Target",
    body: "Share of routine status and document follow-ups routed cleanly before operator escalation.",
    source: "Pilot KPI benchmark",
  },
  {
    value: "$3.50",
    label: "Projected Cost Savings",
    body: "Target unit-economics baseline used to evaluate operational impact during Week 4 sign-off.",
    source: "Business-case model",
  },
  {
    value: "₦10M+",
    label: "NDPA Penalty Exposure",
    body: "Statutory non-compliance exposure that structured consent and audit logging help teams mitigate.",
    source: "NDPA compliance planning",
  },
];

export function RoiMetrics() {
  return (
    <section id="roi" className="bg-slate-950 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-500">
            Pilot Benchmarks
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
            Measure Pilot Impact Against Clear Baselines
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="flex flex-col rounded-xl border border-slate-700 bg-slate-900 p-6 text-center transition-colors hover:border-slate-600 hover:bg-slate-800"
            >
              <div className="text-4xl font-black text-amber-500 sm:text-5xl">
                {metric.value}
              </div>
              <div className="mt-3 text-base font-semibold text-slate-100">
                {metric.label}
              </div>
              <div className="mt-2 text-sm text-slate-400">{metric.body}</div>
              <div className="mt-auto pt-4 text-xs text-slate-500">{metric.source}</div>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <BookDemoButton
            location="roi"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-8 py-4 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
          >
            Book a Pilot Discovery Call
            <ArrowRight className="h-4 w-4" />
          </BookDemoButton>
        </div>
      </div>
    </section>
  );
}
