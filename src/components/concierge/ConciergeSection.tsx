"use client";

import { useMemo, useState } from "react";
import sales from "../../../knowledge/sales.json";

import { Badge } from "@/components/ui/badge";
import { SHADOWSPARK_WHATSAPP_NUMBER } from "@/lib/contact-channels";

import AuditBookingModal from "./AuditBookingModal";
import type { ConciergeAnalyticsCallback } from "./conciergeAnalytics";
import RevenueConciergeDemo, { type DemoTheme, type NicheKey, type ShadowSparkConfig } from "./RevenueConciergeDemo";

const NICHE_LABELS: Record<NicheKey, string> = {
  ac: "AC & Home Services",
  clinic: "Clinics & Labs",
  logistics: "Logistics & Dispatch",
  realestate: "Real Estate & Short-Lets",
  automotive: "Auto Repair & Diagnostics",
};

const topics = new Map([
  ["Can you automate WhatsApp?", "WhatsApp enquiries"],
  ["Can you automate restaurant orders?", "Restaurant orders"],
  ["Can I keep a human involved?", "Staff handoff"],
]);
const discovery = sales.filter(entry => topics.has(entry.question));

export interface ConciergeSectionProps {
  initialNiche?: NicheKey;
  initialTheme?: DemoTheme;
  apiEndpoint?: string;
  auditEndpoint?: string;
  onAnalyticsEvent?: ConciergeAnalyticsCallback;
}

/**
 * Home page section: interactive WhatsApp Revenue Concierge demo.
 * Every business, price, order and booking in it is sample data, and the
 * section says so above the demo.
 */
export function ConciergeSection({
  initialNiche = "ac",
  initialTheme = "dark",
  apiEndpoint = "/api/concierge-demo",
  auditEndpoint = "/api/audit-lead",
  onAnalyticsEvent,
}: ConciergeSectionProps) {
  const [activeNiche, setActiveNiche] = useState<NicheKey>(initialNiche);
  const [modalOpen, setModalOpen] = useState(false);
  const [topic, setTopic] = useState<string>();
  const [auditNotes, setAuditNotes] = useState("");
  const nicheLabel = NICHE_LABELS[activeNiche];

  const config: Partial<ShadowSparkConfig> = useMemo(
    () => ({
      brandName: "ShadowSpark Technologies",
      domain: "shadowspark-tech.com",
      whatsappNumber: SHADOWSPARK_WHATSAPP_NUMBER,
      auditPrefill: `Hi ShadowSpark, I tried the ${nicheLabel} concierge demo on shadowspark-tech.com and I'd like a 15-minute revenue audit.`,
      apiEndpoint,
    }),
    [nicheLabel, apiEndpoint],
  );

  return (
    <section
      id="revenue-concierge"
      aria-labelledby="revenue-concierge-title"
      className="border-y border-slate-800 bg-slate-950 px-4 py-20 text-slate-50 sm:px-6 lg:px-8"
    >
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          <Badge>WhatsApp AI</Badge>
          <Badge variant="outline" data-testid="concierge-demo-label">
            Interactive demo · sample businesses and sample data
          </Badge>
        </div>
        <h2 id="revenue-concierge-title" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          See how a WhatsApp revenue concierge quotes, protects margins and books
        </h2>
        <p className="mt-4 text-sm text-slate-400 sm:text-base">
          Pick a sample business, step through a conversation, or type your own message. The
          assistant answers from the business&apos;s rules, and fixed guardrails stop it from
          discounting below the floor, giving medical advice, promising delivery times it
          can&apos;t keep, allowing parties and reduced deposits at a short-let or offering
          roadside brake repairs and extended warranties at a workshop.
        </p>
        <p className="mt-3 text-xs text-slate-500">
          The businesses, customers, prices, order numbers and bookings shown are made up for this
          demo. Nothing here is a real customer or a real transaction.
        </p>
      </div>

      <RevenueConciergeDemo
        initialNiche={activeNiche}
        initialTheme={initialTheme}
        config={config}
        onAnalyticsEvent={onAnalyticsEvent}
        onNicheChange={setActiveNiche}
        onOpenAuditModal={({ niche, notes }) => {
          setTopic(undefined);
          setActiveNiche(niche);
          setAuditNotes(notes ?? `Interested in a WhatsApp concierge for ${NICHE_LABELS[niche]}`);
          setModalOpen(true);
        }}
      />

      <div className="mx-auto mt-6 max-w-3xl divide-y divide-slate-700">
        {discovery.map(({ question, answer }) => (
          <details key={question} className="py-3">
            <summary className="cursor-pointer font-medium">{question}</summary>
            <p className="my-3 text-sm text-slate-300">{answer}</p>
            <button type="button" className="text-sm text-emerald-300 underline" onClick={() => {
              setTopic(topics.get(question));
              setAuditNotes(question);
              setModalOpen(true);
            }}>Request an audit</button>
          </details>
        ))}
        <p className="pt-3 text-sm text-slate-300">
          For a written quote or a conversation with a person, <a className="underline" href="/contact">contact the team</a>.
        </p>
      </div>

      {modalOpen && (
        <AuditBookingModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          niche={topic ?? nicheLabel}
          domain="shadowspark-tech.com"
          endpoint={auditEndpoint}
          defaultSource="audit_modal"
          defaultNotes={auditNotes}
          onAnalyticsEvent={onAnalyticsEvent}
        />
      )}
    </section>
  );
}

export default ConciergeSection;
