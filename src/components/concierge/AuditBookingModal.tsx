"use client";

import React, { useEffect, useState } from "react";
import {
  ConciergeAnalyticsCallback,
  trackConciergeEvent,
} from "./conciergeAnalytics";
import { Button } from "@/components/ui/button";
import { AuditLeadPayload, submitAuditLead } from "./auditLeadClient";

export interface AuditBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  niche: string;
  /** Used only for analytics labels. */
  domain: string;
  endpoint?: string;
  defaultSource?: AuditLeadPayload["source"];
  defaultNotes?: string;
  onAnalyticsEvent?: ConciergeAnalyticsCallback;
}

export const AuditBookingModal: React.FC<AuditBookingModalProps> = ({
  isOpen,
  onClose,
  niche,
  domain,
  endpoint = "/api/audit-lead",
  defaultSource = "audit_modal",
  defaultNotes = "",
  onAnalyticsEvent,
}) => {
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phoneOrWhatsapp, setPhoneOrWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [monthlyLeadsEstimate, setMonthlyLeadsEstimate] = useState("");
  const [notes, setNotes] = useState(defaultNotes);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    message: string;
    whatsappUrl: string;
    mode: "saved" | "whatsapp_fallback";
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!contactName.trim() || !phoneOrWhatsapp.trim()) {
      setErrorMsg("Please enter your name and WhatsApp or phone number.");
      return;
    }

    setSubmitting(true);
    const payload: AuditLeadPayload = {
      source: defaultSource,
      niche,
      businessName: businessName.trim() || undefined,
      contactName: contactName.trim(),
      phoneOrWhatsapp: phoneOrWhatsapp.trim(),
      email: email.trim() || undefined,
      monthlyLeadsEstimate: monthlyLeadsEstimate || undefined,
      notes: notes.trim() || undefined,
    };

    const res = await submitAuditLead(payload, endpoint);
    setSubmitting(false);
    if (res.fieldError) {
      setErrorMsg(res.fieldError);
      return;
    }
    setResult({ message: res.message, whatsappUrl: res.whatsappUrl, mode: res.mode });

    trackConciergeEvent(
      "concierge_audit_submitted",
      {
        domain,
        niche,
        mode: res.mode,
      },
      onAnalyticsEvent
    );
  };

  const resetAndClose = () => {
    setResult(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ss-audit-modal-title"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-400/20 bg-[#111827] p-6 text-slate-50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-400/15 pb-4">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-emerald-400">
              ShadowSpark Technologies • {niche.toUpperCase()}
            </p>
            <h3 id="ss-audit-modal-title" className="mt-1 text-lg font-bold text-white">
              Request a 15-minute revenue audit
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg border border-slate-400/20 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white"
          >
            ✕
          </button>
        </div>

        {result ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
              {result.message}
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={result.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-xl bg-emerald-500 px-4 py-2.5 text-center text-sm font-bold text-emerald-950 no-underline hover:opacity-95"
              >
                {result.mode === "saved" ? "Message us on WhatsApp too" : "Send on WhatsApp"}
              </a>
              <button
                type="button"
                onClick={resetAndClose}
                className="cursor-pointer rounded-xl border border-slate-400/25 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {errorMsg && (
              <div className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-slate-400/20 bg-[#0f172a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  WhatsApp / Phone *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={32}
                  autoComplete="tel"
                  value={phoneOrWhatsapp}
                  onChange={(e) => setPhoneOrWhatsapp(e.target.value)}
                  placeholder="+234 803..."
                  className="w-full rounded-lg border border-slate-400/20 bg-[#0f172a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Business Name
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Your business name"
                  className="w-full rounded-lg border border-slate-400/20 bg-[#0f172a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Monthly WhatsApp Inquiries
                </label>
                <select
                  value={monthlyLeadsEstimate}
                  onChange={(e) => setMonthlyLeadsEstimate(e.target.value)}
                  className="w-full rounded-lg border border-slate-400/20 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                >
                  <option value="">Not specified</option>
                  <option value="Under 100 / mo">Under 100 / mo</option>
                  <option value="100–500 / mo">100–500 / mo</option>
                  <option value="500–2,000 / mo">500–2,000 / mo</option>
                  <option value="2,000+ / mo">2,000+ / mo</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Work Email (optional)
              </label>
              <input
                type="email"
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ops@yourbusiness.com"
                className="w-full rounded-lg border border-slate-400/20 bg-[#0f172a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Pricing Floors, Booking Rules or Bottlenecks
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tell us what quotes, guardrails, or booking steps you want automated..."
                className="w-full rounded-lg border border-slate-400/20 bg-[#0f172a] px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
              />
            </div>

            <p className="text-[0.7rem] leading-relaxed text-slate-400">
              We use these details only to contact you about this audit. See our{" "}
              <a href="/privacy" className="underline hover:text-slate-200">
                privacy policy
              </a>
              .
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={resetAndClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting} data-analytics="concierge-audit-submit">
                {submitting ? "Sending..." : "Request my audit"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuditBookingModal;
