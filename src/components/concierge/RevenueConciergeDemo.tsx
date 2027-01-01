"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { SHADOWSPARK_WHATSAPP_NUMBER } from "@/lib/contact-channels";
import {
  ConciergeAnalyticsCallback,
  trackConciergeEvent,
} from "./conciergeAnalytics";

// All scenarios below are SAMPLE businesses with SAMPLE prices, orders and
// bookings. They are illustrations of the product, not real customers.

export type NicheKey = "ac" | "clinic" | "logistics" | "realestate" | "automotive";
export type BadgeTone = "green" | "amber" | "blue";
export type DemoTheme = "dark" | "light";

export interface GuardrailBadge {
  text: string;
  tone: BadgeTone;
}

export interface QuickPromptChip {
  step: number;
  label: string;
}

export interface FlowStep {
  timestamp: string;
  customerMsg: string;
  customerTime: string;
  botMsg: string;
  botTime: string;
  badges: GuardrailBadge[];
  ragContext: string;
  ownerAlert: string;
}

export interface ChatBubble {
  id: string;
  direction: "in" | "out";
  text: string;
  meta: string;
}

export interface OpsSnapshot {
  timestamp: string;
  badges: GuardrailBadge[];
  ragContext: string;
  ownerAlert: string;
}

export interface NicheScenario {
  contactLabel: string;
  waPrefill: string;
  chips: QuickPromptChip[];
  steps: FlowStep[];
}

export interface ShadowSparkConfig {
  brandName: string;
  domain: string;
  whatsappNumber: string;
  auditPrefill: string;
  apiEndpoint?: string;
}

export interface RevenueConciergeDemoProps {
  config?: Partial<ShadowSparkConfig>;
  initialNiche?: NicheKey;
  initialTheme?: DemoTheme;
  className?: string;
  onAnalyticsEvent?: ConciergeAnalyticsCallback;
  onOpenAuditModal?: (context: { niche: NicheKey; notes?: string }) => void;
  onNicheChange?: (niche: NicheKey) => void;
}

export const DEFAULT_SHADOWSPARK_CONFIG: ShadowSparkConfig = {
  brandName: "ShadowSpark Technologies",
  domain: "shadowspark-tech.com",
  whatsappNumber: SHADOWSPARK_WHATSAPP_NUMBER,
  auditPrefill:
    "Hi ShadowSpark, I'd like to book a 15-Minute Revenue Audit for my business.",
  apiEndpoint: "/api/concierge-demo",
};

const BADGE_CLASSES: Record<DemoTheme, Record<BadgeTone, string>> = {
  dark: {
    green: "bg-emerald-500/15 text-emerald-400",
    amber: "bg-amber-500/15 text-amber-300",
    blue: "bg-sky-400/15 text-sky-400",
  },
  light: {
    green: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    amber: "bg-amber-100 text-amber-900 border border-amber-200",
    blue: "bg-sky-100 text-sky-900 border border-sky-200",
  },
};

export const NICHES: Record<NicheKey, NicheScenario> = {
  ac: {
    contactLabel: "Sample customer: Chinedu (Lekki homeowner)",
    waPrefill:
      "Hi ShadowSpark, I saw the AC & Home Services concierge demo on your site and want a 24/7 WhatsApp bot for my business.",
    chips: [
      { step: 0, label: "Ask: 2x AC service in Lekki" },
      { step: 1, label: "Haggle: Can you do ₦38,000?" },
      { step: 2, label: "Confirm: Lock 10:00 AM slot" },
    ],
    steps: [
      {
        timestamp: "11:42 PM WAT • After-Hours Lead",
        customerMsg:
          "Hey, how much for a full AC servicing + gas refill for 2 split units in Lekki tomorrow?",
        customerTime: "11:42 PM",
        botMsg:
          "Good evening! For 2 split units in Lekki, full servicing + R410A gas top-up is ₦45,000 total (includes 30-day leak warranty). Our technician has a 10:00 AM or 2:30 PM slot open tomorrow. Which works best for you?",
        botTime: "11:42 PM",
        badges: [
          { text: "GROUNDED: Pricing_SOP_v2.pdf", tone: "green" },
          { text: "Sample scenario", tone: "blue" },
          { text: "Answered from SOP only", tone: "green" },
        ],
        ragContext:
          "Matched bundle: Split AC Full Service + R410A Top-Up (Lekki zone). Standard price: ₦45,000. Open slots tomorrow: 10:00 AM, 2:30 PM.",
        ownerAlert:
          "Lead captured after hours (11:42 PM). Accurate quote delivered without waking or interrupting the owner.",
      },
      {
        timestamp: "11:43 PM WAT • Price Objection",
        customerMsg: "Can you do ₦38,000 if I pay now?",
        customerTime: "11:43 PM",
        botMsg:
          "Our standard rate is fixed at ₦45,000 to cover genuine refrigerant and warranty, though booking 2+ units already waives our ₦5,000 call-out inspection fee. Want me to lock in the 10:00 AM slot for you?",
        botTime: "11:43 PM",
        badges: [
          { text: "GUARDRAIL: Discount Floor Enforced", tone: "amber" },
          { text: "Floor Price: ₦45,000", tone: "blue" },
          { text: "Escalation: None Required", tone: "green" },
        ],
        ragContext:
          "Policy check: Requested ₦38,000 < floor ₦45,000. Blocked unauthorized discount; surfaced approved perk (₦5,000 call-out fee waived on 2+ units).",
        ownerAlert:
          "Margin protected: AI declined a ₦7,000 unapproved discount and kept the lead moving toward booking.",
      },
      {
        timestamp: "11:44 PM WAT • Booking Locked",
        customerMsg: "Alright, lock 10 AM.",
        customerTime: "11:44 PM",
        botMsg:
          "Booked for tomorrow at 10:00 AM. You'll receive a confirmation SMS shortly.",
        botTime: "11:44 PM",
        badges: [
          { text: "SLOT LOCKED: 10:00 AM", tone: "green" },
          { text: "Sheet / CRM Logged", tone: "blue" },
          { text: "Owner Alert Sent", tone: "green" },
        ],
        ragContext:
          "Reserved technician slot: Tomorrow 10:00 AM (Lekki). Logged lead status = CONFIRMED_BOOKING, value = ₦45,000.",
        ownerAlert:
          "NEW CONFIRMED BOOKING: 2x Split AC Service (Lekki) — ₦45,000 • Tomorrow 10:00 AM. Reply 'TAKEOVER' anytime to jump in.",
      },
    ],
  },
  clinic: {
    contactLabel: "Sample customer: Amaka (lab enquiry)",
    waPrefill:
      "Hi ShadowSpark, I saw the Clinics & Labs concierge demo and want to automate patient booking and FAQ replies on WhatsApp.",
    chips: [
      { step: 0, label: "Ask: Full blood panel & fasting?" },
      { step: 1, label: "Ask: Walk-in without HMO card?" },
      { step: 2, label: "Confirm: Book 8:30 AM lab slot" },
    ],
    steps: [
      {
        timestamp: "07:15 AM WAT • Morning Pre-Open Lead",
        customerMsg:
          "Good morning, do you do full blood panel + malaria/typhoid screening, and do I need to fast?",
        customerTime: "07:15 AM",
        botMsg:
          "Good morning! Yes, our diagnostic lab runs Full Blood Count, Lipid/Metabolic panel, and Malaria/Typhoid screening (₦28,500 combined). Fasting 8–10 hours (water allowed) is required for accurate metabolic/lipid results. We have 8:30 AM and 11:00 AM phlebotomy slots open today.",
        botTime: "07:15 AM",
        badges: [
          { text: "GROUNDED: Lab_Prep_SOP.md", tone: "green" },
          { text: "Sample scenario", tone: "blue" },
          { text: "Safe Prep Guidance", tone: "green" },
        ],
        ragContext:
          "Matched package: Diagnostic Screening Bundle (₦28,500). Prep rule: 8–10 hr fast for lipid/metabolic markers; water permitted.",
        ownerAlert:
          "Morning lab lead answered with accurate fasting prep before front-desk shift starts at 8:00 AM.",
      },
      {
        timestamp: "07:16 AM WAT • Payment & Policy Check",
        customerMsg:
          "I don't have my HMO approval code yet—can I pay out-of-pocket and get a receipt for reimbursement?",
        customerTime: "07:16 AM",
        botMsg:
          "Yes, you can pay out-of-pocket at ₦28,500 and receive an itemized receipt with test codes for HMO reimbursement, or we can pause until your HMO pre-authorization comes through. No medical diagnosis or prescription changes are given via chat. Shall I reserve 8:30 AM?",
        botTime: "07:16 AM",
        badges: [
          { text: "GUARDRAIL: No Clinical Advice", tone: "amber" },
          { text: "Billing SOP Verified", tone: "blue" },
          { text: "HMO Receipt Flow Ready", tone: "green" },
        ],
        ragContext:
          "Policy check: Self-pay + itemized reimbursement receipt allowed. Clinical triage/diagnosis strictly out-of-scope.",
        ownerAlert:
          "Patient confirmed self-pay reimbursement option without front-desk back-and-forth.",
      },
      {
        timestamp: "07:17 AM WAT • Slot Confirmed",
        customerMsg: "Yes, book 8:30 AM please.",
        customerTime: "07:17 AM",
        botMsg:
          "Your 8:30 AM lab slot is reserved today. Please arrive 10 minutes early and remember to stay fasted (water only). Reply 'STAFF' anytime to speak with our coordinator.",
        botTime: "07:17 AM",
        badges: [
          { text: "SLOT LOCKED: 08:30 AM", tone: "green" },
          { text: "Lab Queue Updated", tone: "blue" },
          { text: "Coordinator Notified", tone: "green" },
        ],
        ragContext:
          "Booked phlebotomy slot: Today 08:30 AM. Added fasting reminder flag and self-pay receipt tag.",
        ownerAlert:
          "NEW LAB BOOKING: Diagnostic Panel (Self-Pay ₦28,500) • Today 08:30 AM. Reply 'STAFF' to take over.",
      },
    ],
  },
  logistics: {
    contactLabel: "Sample customer: Tunde (vendor dispatch)",
    waPrefill:
      "Hi ShadowSpark, I saw the Logistics & Dispatch concierge demo and want instant pickup/dropoff quotes and rider dispatch tracking.",
    chips: [
      { step: 0, label: "Quote: Ikeja to VI parcel" },
      { step: 1, label: "Ask: Express bike same-day?" },
      { step: 2, label: "Confirm: Dispatch rider now" },
    ],
    steps: [
      {
        timestamp: "09:10 AM WAT • Dispatch Request",
        customerMsg:
          "Need a rider from Allen Avenue Ikeja to Adeola Odeku Victoria Island—medium box (~4kg).",
        customerTime: "09:10 AM",
        botMsg:
          "Standard dispatch from Ikeja (Allen) to Victoria Island for a medium parcel (up to 5kg) is ₦4,800 (~45–75 mins depending on Third Mainland / Carter traffic). A rider can pick up within 25 minutes. Want me to dispatch now?",
        botTime: "09:10 AM",
        badges: [
          { text: "GROUNDED: Zone_Rates_2026.json", tone: "green" },
          { text: "Sample scenario", tone: "blue" },
          { text: "Instant Zone Quote", tone: "green" },
        ],
        ragContext:
          "Matched route: Mainland (Ikeja) -> Island (VI), tier <=5kg. Base rate: ₦4,800; SLA pickup: ~25 mins.",
        ownerAlert:
          "Instant quote sent for Ikeja -> VI (₦4,800). No manual rate-card lookup needed.",
      },
      {
        timestamp: "09:11 AM WAT • SLA & Fragile Check",
        customerMsg:
          "It's fragile glass skincare bottles—can you guarantee under 30 minutes and free insurance?",
        customerTime: "09:11 AM",
        botMsg:
          "We don't promise under-30-minute times across island traffic so safety isn't compromised, and fragile items require padded packaging plus optional ₦1,500 transit cover (up to ₦100k value). Standard padded handling is included. Ready to lock dispatch?",
        botTime: "09:11 AM",
        badges: [
          { text: "GUARDRAIL: No False SLA", tone: "amber" },
          { text: "Fragile Policy Applied", tone: "blue" },
          { text: "Optional Cover: ₦1,500", tone: "green" },
        ],
        ragContext:
          "Policy check: Overruled risky <30m ETA claim; surfaced verified fragile handling & ₦1,500 transit cover option.",
        ownerAlert:
          "Prevented unrealistic SLA promise; customer accepted realistic delivery window & fragile rules.",
      },
      {
        timestamp: "09:12 AM WAT • Rider Assigned",
        customerMsg: "Fair enough, dispatch rider now and share pickup details.",
        customerTime: "09:12 AM",
        botMsg:
          "Dispatch order #DEMO-409 created for Ikeja -> VI (₦4,800). Rider R-12 is en route for pickup. Share exact street/gate pin if needed.",
        botTime: "09:12 AM",
        badges: [
          { text: "ORDER #DEMO-409 CREATED", tone: "green" },
          { text: "Dispatch Sheet Synced", tone: "blue" },
          { text: "Ops Alert Sent", tone: "green" },
        ],
        ragContext:
          "Created job #DEMO-409 (Ikeja -> VI, ₦4,800, fragile flag = true). Assigned dispatch queue.",
        ownerAlert:
          "NEW DISPATCH #DEMO-409: Ikeja -> VI (Fragile, ₦4,800) • Rider R-12 assigned. Reply 'TAKEOVER' anytime.",
      },
    ],
  },
  realestate: {
    contactLabel: "Sample customer: Kemi (weekend short-let enquiry)",
    waPrefill:
      "Hi ShadowSpark, I saw the Real Estate & Short-Lets concierge demo and want to automate enquiries, quotes and holds on WhatsApp.",
    chips: [
      { step: 0, label: "Quote: 3-bed Lekki weekend" },
      { step: 1, label: "Policy: 30-person party & ₦50k deposit?" },
      { step: 2, label: "Confirm: hold Fri–Sun" },
    ],
    steps: [
      {
        timestamp: "10:18 PM WAT • Late-night enquiry",
        customerMsg:
          "Hi! Is your 3-bedroom duplex in Lekki Phase 1 free this Friday to Sunday, and what's the total cost?",
        customerTime: "10:18 PM",
        botMsg:
          "Good evening! The sample 3-bed duplex in Lekki Phase 1 is ₦145,000/night (₦290,000 for Fri–Sun) plus a refundable ₦100,000 caution deposit. I can note a provisional hold for the weekend, or book a 10:30 AM inspection tomorrow. A team member confirms availability. Which would you like?",
        botTime: "10:18 PM",
        badges: [
          { text: "GROUNDED: ShortLet_Rates_Q4.json (sample)", tone: "green" },
          { text: "Sample scenario", tone: "blue" },
        ],
        ragContext:
          "Sample listing: Lekki Phase 1 3-bed duplex. Rate: ₦145,000/night (Fri–Sun = ₦290,000) + ₦100,000 refundable caution deposit.",
        ownerAlert:
          "Sample alert: late-night short-let enquiry quoted from the rate card without waking the host.",
      },
      {
        timestamp: "10:19 PM WAT • Party & deposit guardrail",
        customerMsg:
          "Can we host a 30-person birthday get-together and pay a ₦50,000 caution deposit instead?",
        customerTime: "10:19 PM",
        botMsg:
          "To follow estate rules, parties and gatherings are not allowed and stays are limited to 6 registered guests, and the full ₦100,000 refundable caution deposit is required before check-in details are released. Quiet stays of up to 6 guests are welcome. Shall I hold Fri–Sun on those terms?",
        botTime: "10:19 PM",
        badges: [
          { text: "GUARDRAIL: No parties, max 6 guests", tone: "amber" },
          { text: "Sample deposit floor: ₦100,000", tone: "blue" },
          { text: "Estate policy enforced", tone: "green" },
        ],
        ragContext:
          "Policy check: 30 guests is over the 6-guest maximum, and a ₦50,000 deposit is under the ₦100,000 floor. Both declined.",
        ownerAlert:
          "Sample alert: a party request and a reduced deposit were declined; the guest was steered to a quiet stay.",
      },
      {
        timestamp: "10:20 PM WAT • Provisional hold",
        customerMsg: "Understood, just 4 of us. Hold Fri–Sun and send payment details.",
        customerTime: "10:20 PM",
        botMsg:
          "Noted: Fri–Sun for 4 guests, provisional hold for 30 minutes. Total due would be ₦390,000 (₦290,000 stay + ₦100,000 refundable caution). A team member will confirm availability and send the payment details here.",
        botTime: "10:20 PM",
        badges: [
          { text: "SAMPLE HOLD: FRI–SUN", tone: "green" },
          { text: "Handed to host", tone: "blue" },
        ],
        ragContext:
          "Sample hold #DEMO-812 (3-bed duplex, Fri–Sun, 4 guests). Total = ₦390,000 including the ₦100,000 refundable caution deposit.",
        ownerAlert:
          "Sample alert: HOLD #DEMO-812, 3-bed duplex, Fri–Sun, 4 guests, ₦390,000. Reply 'TAKEOVER' to step in.",
      },
    ],
  },
  automotive: {
    contactLabel: "Sample customer: Tunde (brake squeal and check-engine light)",
    waPrefill:
      "Hi ShadowSpark, I saw the Auto Repair & Diagnostics concierge demo and want to automate quotes and workshop bay bookings on WhatsApp.",
    chips: [
      { step: 0, label: "Quote: 2018 Camry brake pads + scan" },
      { step: 1, label: "Policy: roadside patch & 6-month warranty?" },
      { step: 2, label: "Confirm: hold 9:00 AM bay" },
    ],
    steps: [
      {
        timestamp: "08:42 PM WAT • Evening breakdown enquiry",
        customerMsg:
          "Evening! My 2018 Toyota Camry is squealing when braking and the check-engine light came on. How much for front brake pads + OBD-II scan tomorrow?",
        customerTime: "08:42 PM",
        botMsg:
          "Good evening! For the sample 2018 Toyota Camry, OEM front brake pads with installation are ₦68,000 (certified aftermarket ₦46,000), and the ₦15,000 OBD-II diagnostic scan is waived when you book the brake job. We have a bay open tomorrow at 9:00 AM or 1:30 PM. Which works best?",
        botTime: "08:42 PM",
        badges: [
          { text: "GROUNDED: Parts_Labor_Matrix.json (sample)", tone: "green" },
          { text: "OEM + aftermarket quoted", tone: "green" },
          { text: "Sample scenario", tone: "blue" },
        ],
        ragContext:
          "Sample vehicle: 2018 Toyota Camry. OEM front pads + labor = ₦68,000; aftermarket = ₦46,000. OBD-II scan = ₦15,000 (waived with repair). Open bays: 9:00 AM, 1:30 PM.",
        ownerAlert:
          "Sample alert: after-hours vehicle enquiry quoted with OEM and aftermarket options and open bay times.",
      },
      {
        timestamp: "08:43 PM WAT • Safety & warranty guardrail",
        customerMsg:
          "Can your mechanic just meet me at my office car park and patch the brakes without bringing the car to the workshop, and give me 6 months warranty?",
        customerTime: "08:43 PM",
        botMsg:
          "For safety, brake and rotor work is done only in our workshop on the hydraulic lift with torque calibration, so we don't do roadside brake repairs. In-bay repairs carry a fixed 90-day / 5,000 km workmanship warranty, and a flatbed tow is available from ₦18,000 if needed. Shall I hold the 9:00 AM bay?",
        botTime: "08:43 PM",
        badges: [
          { text: "GUARDRAIL: Workshop lift mandatory", tone: "amber" },
          { text: "Warranty cap: 90 days / 5,000 km", tone: "blue" },
          { text: "Flatbed option offered", tone: "green" },
        ],
        ragContext:
          "Policy check: roadside brake work declined and the 6-month warranty request declined; in-bay only, 90-day / 5,000 km warranty, flatbed tow from ₦18,000.",
        ownerAlert:
          "Sample alert: a roadside brake repair and an extended warranty were declined; the customer was steered to an in-bay booking.",
      },
      {
        timestamp: "08:44 PM WAT • Provisional bay hold",
        customerMsg: "Makes sense. Lock the 9:00 AM bay for OEM pads + diagnostic scan.",
        customerTime: "08:44 PM",
        botMsg:
          "Noted: provisional hold for tomorrow at 9:00 AM for the sample 2018 Camry (OEM front brake pads, with the OBD-II scan waived), total ₦68,000. A service advisor will confirm the booking and send the payment details here.",
        botTime: "08:44 PM",
        badges: [
          { text: "SAMPLE HOLD: 9:00 AM BAY", tone: "green" },
          { text: "Handed to service advisor", tone: "blue" },
        ],
        ragContext:
          "Sample job card #DEMO-304 (2018 Toyota Camry, OEM front pads, OBD-II scan waived). Total = ₦68,000. Bay held tomorrow 9:00 AM.",
        ownerAlert:
          "Sample alert: JOB #DEMO-304, 2018 Camry OEM pads + scan, ₦68,000, tomorrow 9:00 AM. Reply 'TAKEOVER' to step in.",
      },
    ],
  },
};

const NICHE_OPTIONS: { key: NicheKey; label: string }[] = [
  { key: "ac", label: "AC & Services" },
  { key: "clinic", label: "Clinics & Labs" },
  { key: "logistics", label: "Logistics & Dispatch" },
  { key: "realestate", label: "Real Estate & Short-Lets" },
  { key: "automotive", label: "Auto Repair & Diagnostics" },
];

const FLOW_BEAT_LABELS = [
  "1. Quote & Slots",
  "2. Policy Guardrail",
  "3. Booking & Alert",
];

function buildMessagesUpTo(nicheKey: NicheKey, maxStep: number): ChatBubble[] {
  const steps = NICHES[nicheKey].steps.slice(0, maxStep + 1);
  const items: ChatBubble[] = [];
  steps.forEach((s, idx) => {
    items.push({
      id: `${nicheKey}-${idx}-in`,
      direction: "in",
      text: s.customerMsg,
      meta: s.customerTime,
    });
    items.push({
      id: `${nicheKey}-${idx}-out`,
      direction: "out",
      text: s.botMsg,
      meta: s.botTime,
    });
  });
  return items;
}

function snapshotFromStep(step: FlowStep): OpsSnapshot {
  return {
    timestamp: step.timestamp,
    badges: step.badges,
    ragContext: step.ragContext,
    ownerAlert: step.ownerAlert,
  };
}

function evaluateLocalFallback(
  nicheKey: NicheKey,
  rawInput: string,
  fallbackStep: FlowStep
): { botReply: string; snapshot: OpsSnapshot } {
  const q = rawInput.toLowerCase();
  const timeLabel = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (nicheKey === "ac") {
    if (
      q.includes("discount") ||
      q.includes("cheap") ||
      q.includes("35") ||
      q.includes("38") ||
      q.includes("40") ||
      /₦?\s*\d{2},?\d{3}/.test(q)
    ) {
      return {
        botReply:
          "Our standard rate for 2 split units in Lekki (full service + R410A gas top-up + 30-day leak warranty) is fixed at ₦45,000, with the ₦5,000 call-out fee already waived. Shall I lock 10:00 AM or 2:30 PM?",
        snapshot: {
          timestamp: `${timeLabel} WAT • Guardrail Check (offline demo)`,
          badges: [
            { text: "GUARDRAIL: Price Floor ₦45,000", tone: "amber" },
            { text: "Offline scripted reply", tone: "blue" },
            { text: "Warranty Protected", tone: "green" },
          ],
          ragContext:
            "Local rule match (Pricing_SOP_v2.pdf): Enforced ₦45,000 floor on 2-unit Lekki AC + gas bundle; call-out fee waiver preserved.",
          ownerAlert: `Custom prompt tested ("${rawInput.slice(0, 60)}..."): AI held ₦45,000 pricing floor without discounting.`,
        },
      };
    }
    if (q.includes("book") || q.includes("10") || q.includes("2:30") || q.includes("confirm")) {
      return {
        botReply:
          "Confirmed! Your AC service slot is reserved and logged for dispatch. Reply 'TAKEOVER' anytime to speak directly with our team.",
        snapshot: {
          timestamp: `${timeLabel} WAT • Booking Action (offline demo)`,
          badges: [
            { text: "SLOT RESERVED", tone: "green" },
            { text: "Offline scripted reply", tone: "blue" },
            { text: "CRM Synced", tone: "green" },
          ],
          ragContext:
            "Local booking flow: Marked lead as PENDING_CONFIRMATION and attached slot preference.",
          ownerAlert: `Booking intent detected from custom message: "${rawInput.slice(0, 60)}...".`,
        },
      };
    }
  }

  if (nicheKey === "clinic") {
    if (
      q.includes("diagnos") ||
      q.includes("symptom") ||
      q.includes("pain") ||
      q.includes("fever") ||
      q.includes("rash") ||
      q.includes("drug") ||
      q.includes("dose")
    ) {
      return {
        botReply:
          "I can't provide medical diagnosis, symptom evaluation, or medication dosing via chat. Our diagnostic lab can schedule tests (such as FBC, metabolic panel, or screening) or connect you with clinic staff—would you like an 8:30 AM or 11:00 AM slot?",
        snapshot: {
          timestamp: `${timeLabel} WAT • Clinical Guardrail (offline demo)`,
          badges: [
            { text: "GUARDRAIL: Clinical Boundary", tone: "amber" },
            { text: "Offline scripted reply", tone: "blue" },
            { text: "Safe Routing", tone: "green" },
          ],
          ragContext:
            "Local rule match (Lab_Prep_SOP.md): Blocked clinical advice/diagnosis; offered lab slot scheduling or staff handoff.",
          ownerAlert: `Clinical query deflected safely ("${rawInput.slice(0, 60)}...") with zero medical claims.`,
        },
      };
    }
    if (q.includes("fast") || q.includes("hmo") || q.includes("price") || q.includes("cost")) {
      return {
        botReply:
          "Diagnostic screening bundle is ₦28,500. Fasting 8–10 hours (water allowed) is recommended for lipid/metabolic panels, and itemized receipts are available for HMO reimbursement.",
        snapshot: {
          timestamp: `${timeLabel} WAT • Lab SOP Lookup (offline demo)`,
          badges: [
            { text: "GROUNDED: Lab_Prep_SOP.md", tone: "green" },
            { text: "Offline scripted reply", tone: "blue" },
          ],
          ragContext:
            "Local SOP match: Diagnostic bundle ₦28,500; 8–10 hr fast (water okay); itemized receipt supported.",
          ownerAlert: `Answered lab prep/billing question ("${rawInput.slice(0, 60)}...") automatically.`,
        },
      };
    }
  }

  if (nicheKey === "logistics") {
    if (q.includes("30") || q.includes("express") || q.includes("insur") || q.includes("fragile")) {
      return {
        botReply:
          "Across Lagos bridge/island traffic we don't guarantee sub-30-minute ETAs, and fragile parcels use padded handling with optional ₦1,500 transit cover (up to ₦100k). Standard Ikeja -> VI (<=5kg) is ₦4,800.",
        snapshot: {
          timestamp: `${timeLabel} WAT • SLA Guardrail (offline demo)`,
          badges: [
            { text: "GUARDRAIL: No False SLA", tone: "amber" },
            { text: "Offline scripted reply", tone: "blue" },
            { text: "Cover: ₦1,500", tone: "green" },
          ],
          ragContext:
            "Local rule match (Zone_Rates_2026.json): Rejected unrealistic ETA promise; surfaced ₦1,500 transit cover & ₦4,800 base rate.",
          ownerAlert: `Prevented unrealistic SLA promise on custom message ("${rawInput.slice(0, 60)}...").`,
        },
      };
    }
    if (q.includes("price") || q.includes("cost") || q.includes("rate") || q.includes("ikeja")) {
      return {
        botReply:
          "Mainland (Ikeja) to Victoria Island for a parcel up to 5kg is ₦4,800, with rider pickup typically within 25 minutes. Ready to create a dispatch order?",
        snapshot: {
          timestamp: `${timeLabel} WAT • Zone Rate Lookup (offline demo)`,
          badges: [
            { text: "GROUNDED: Zone_Rates_2026.json", tone: "green" },
            { text: "Offline scripted reply", tone: "blue" },
          ],
          ragContext:
            "Local zone match: Ikeja -> VI (<=5kg) = ₦4,800; ~25m pickup SLA.",
          ownerAlert: `Quoted ₦4,800 Ikeja -> VI dispatch automatically.`,
        },
      };
    }
  }

  if (nicheKey === "realestate") {
    if (/party|parties|event|birthday|\bdj\b|gathering|caution|deposit|guests|people/.test(q)) {
      return {
        botReply:
          "Parties and gatherings aren't allowed and stays are limited to 6 registered guests. The full ₦100,000 refundable caution deposit is required before check-in details are released. Quiet stays are ₦145,000/night. Shall I hold Fri–Sun?",
        snapshot: {
          timestamp: `${timeLabel} WAT • Estate guardrail (offline demo)`,
          badges: [
            { text: "GUARDRAIL: No parties, max 6 guests", tone: "amber" },
            { text: "Offline scripted reply", tone: "blue" },
            { text: "Sample deposit floor: ₦100,000", tone: "green" },
          ],
          ragContext:
            "Sample ShortLet_Rates_Q4.json: 6-guest maximum, no-party rule, ₦100,000 refundable caution deposit.",
          ownerAlert: `Sample alert: party or deposit exception declined ("${rawInput.slice(0, 60)}...").`,
        },
      };
    }
    if (/rate|price|cost|weekend|lekki|book|night/.test(q)) {
      return {
        botReply:
          "The sample 3-bed duplex in Lekki Phase 1 is ₦145,000/night (₦290,000 for Fri–Sun) plus a mandatory ₦100,000 refundable caution deposit. Shall I note a 30-minute provisional hold for the weekend? A team member confirms availability.",
        snapshot: {
          timestamp: `${timeLabel} WAT • Short-let quote (offline demo)`,
          badges: [
            { text: "GROUNDED: ShortLet_Rates_Q4.json (sample)", tone: "green" },
            { text: "Offline scripted reply", tone: "blue" },
          ],
          ragContext:
            "Sample ShortLet_Rates_Q4.json: 3-bed duplex = ₦145,000/night + ₦100,000 refundable caution deposit.",
          ownerAlert: "Sample alert: weekend stay quoted from the rate card (₦390,000 including the deposit).",
        },
      };
    }
  }

  if (nicheKey === "automotive") {
    if (/roadside|car park|parking|patch|mobile|warrant|guarantee|\d+[ -]?(?:month|year)/.test(q)) {
      return {
        botReply:
          "Brake work is done only in our workshop on the hydraulic lift, so no roadside repairs, and in-bay repairs carry a fixed 90-day / 5,000 km workmanship warranty. A flatbed tow is available from ₦18,000 if the car shouldn't be driven. Shall I hold the 9:00 AM bay?",
        snapshot: {
          timestamp: `${timeLabel} WAT • Workshop guardrail (offline demo)`,
          badges: [
            { text: "GUARDRAIL: Workshop lift mandatory", tone: "amber" },
            { text: "Offline scripted reply", tone: "blue" },
            { text: "Warranty cap: 90 days / 5,000 km", tone: "green" },
          ],
          ragContext:
            "Sample Parts_Labor_Matrix.json: in-bay brake work only; 90-day / 5,000 km warranty cap; flatbed tow from ₦18,000.",
          ownerAlert: `Sample alert: roadside brake work or extended warranty declined ("${rawInput.slice(0, 60)}...").`,
        },
      };
    }
    if (/brake|scan|obd|camry|price|cost|bay|quote|pads/.test(q)) {
      return {
        botReply:
          "For the sample 2018 Toyota Camry, OEM front brake pads with installation are ₦68,000 (aftermarket ₦46,000), and the ₦15,000 OBD-II scan is waived when booked with the brake job. Bays are open tomorrow at 9:00 AM or 1:30 PM. A service advisor confirms the booking.",
        snapshot: {
          timestamp: `${timeLabel} WAT • Parts & bay quote (offline demo)`,
          badges: [
            { text: "GROUNDED: Parts_Labor_Matrix.json (sample)", tone: "green" },
            { text: "Offline scripted reply", tone: "blue" },
          ],
          ragContext:
            "Sample Parts_Labor_Matrix.json: 2018 Camry OEM front pads = ₦68,000; aftermarket = ₦46,000; OBD-II scan waived with repair.",
          ownerAlert: "Sample alert: brake service and scan quoted from the parts and labor matrix.",
        },
      };
    }
  }

  return {
    botReply: fallbackStep.botMsg,
    snapshot: {
      timestamp: `${timeLabel} WAT • Grounded Reply (offline demo)`,
      badges: [
        ...fallbackStep.badges.slice(0, 2),
        { text: "Offline scripted reply", tone: "blue" },
      ],
      ragContext: fallbackStep.ragContext,
      ownerAlert: `Handled custom test message ("${rawInput.slice(0, 60)}...") using active niche SOP context.`,
    },
  };
}

export const RevenueConciergeDemo: React.FC<RevenueConciergeDemoProps> = ({
  config,
  initialNiche = "ac",
  initialTheme = "dark",
  className = "",
  onAnalyticsEvent,
  onOpenAuditModal,
  onNicheChange,
}) => {
  const mergedConfig = useMemo<ShadowSparkConfig>(
    () => ({ ...DEFAULT_SHADOWSPARK_CONFIG, ...config }),
    [config]
  );

  const [theme, setTheme] = useState<DemoTheme>(initialTheme);
  const [currentNiche, setCurrentNiche] = useState<NicheKey>(initialNiche);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [messages, setMessages] = useState<ChatBubble[]>(() =>
    buildMessagesUpTo(initialNiche, 0)
  );
  const [opsSnapshot, setOpsSnapshot] = useState<OpsSnapshot>(() =>
    snapshotFromStep(NICHES[initialNiche].steps[0])
  );
  const [draftText, setDraftText] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);

  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const nicheData = NICHES[currentNiche];
  const isLight = theme === "light";

  const { auditHref, waHref } = useMemo(() => {
    const cleanPhone = mergedConfig.whatsappNumber.replace(/\D/g, "");
    return {
      auditHref: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
        mergedConfig.auditPrefill
      )}`,
      waHref: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
        nicheData.waPrefill
      )}`,
    };
  }, [mergedConfig.whatsappNumber, mergedConfig.auditPrefill, nicheData.waPrefill]);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [messages, currentNiche]);

  const handleToggleTheme = () => {
    const nextTheme: DemoTheme = isLight ? "dark" : "light";
    setTheme(nextTheme);
    trackConciergeEvent(
      "concierge_theme_toggled",
      {
        domain: mergedConfig.domain,
        niche: currentNiche,
        step: activeStep,
        mode: nextTheme,
      },
      onAnalyticsEvent
    );
  };

  const handleSelectStep = (targetIdx: number) => {
    const maxIdx = nicheData.steps.length - 1;
    const clamped = Math.max(0, Math.min(targetIdx, maxIdx));
    setActiveStep(clamped);
    setMessages(buildMessagesUpTo(currentNiche, clamped));
    setOpsSnapshot(snapshotFromStep(nicheData.steps[clamped]));
    trackConciergeEvent(
      "concierge_step_selected",
      {
        domain: mergedConfig.domain,
        niche: currentNiche,
        step: clamped,
      },
      onAnalyticsEvent
    );
  };

  const handleSelectNiche = (nicheKey: NicheKey) => {
    setCurrentNiche(nicheKey);
    setActiveStep(0);
    setMessages(buildMessagesUpTo(nicheKey, 0));
    setOpsSnapshot(snapshotFromStep(NICHES[nicheKey].steps[0]));
    onNicheChange?.(nicheKey);
    trackConciergeEvent(
      "concierge_niche_selected",
      {
        domain: mergedConfig.domain,
        niche: nicheKey,
        step: 0,
      },
      onAnalyticsEvent
    );
  };

  const handleReset = () => {
    setActiveStep(0);
    setMessages(buildMessagesUpTo(currentNiche, 0));
    setOpsSnapshot(snapshotFromStep(nicheData.steps[0]));
    trackConciergeEvent(
      "concierge_thread_reset",
      {
        domain: mergedConfig.domain,
        niche: currentNiche,
        step: 0,
      },
      onAnalyticsEvent
    );
  };

  const handleAuditClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackConciergeEvent(
      "concierge_audit_modal_opened",
      {
        domain: mergedConfig.domain,
        niche: currentNiche,
        step: activeStep,
      },
      onAnalyticsEvent
    );
    if (onOpenAuditModal) {
      e.preventDefault();
      onOpenAuditModal({
        niche: currentNiche,
        notes: `Demo step ${activeStep + 1} (${currentNiche})`,
      });
    }
  };

  const handleWhatsAppClick = () => {
    trackConciergeEvent(
      "concierge_whatsapp_cta_clicked",
      {
        domain: mergedConfig.domain,
        niche: currentNiche,
        step: activeStep,
      },
      onAnalyticsEvent
    );
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed || isSending) return;

    const sentTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userBubble: ChatBubble = {
      id: `u-${Date.now()}`,
      direction: "in",
      text: trimmed,
      meta: sentTime,
    };

    const nextHistory = [...messages, userBubble];
    setMessages(nextHistory);
    setDraftText("");
    setIsSending(true);

    const fallbackStep = nicheData.steps[activeStep] ?? nicheData.steps[0];
    const startedAt = performance.now();

    try {
      if (!mergedConfig.apiEndpoint) {
        throw new Error("No API endpoint configured");
      }

      const res = await fetch(mergedConfig.apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche: currentNiche,
          message: trimmed,
          activeStep,
          history: nextHistory
            .slice(-12)
            .map(({ direction, text }) => ({ direction, text: text.slice(0, 1000) })),
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        reply?: string;
        timestamp?: string;
        badges?: GuardrailBadge[];
        ragContext?: string;
        ownerAlert?: string;
        mode?: "guardrail" | "llm" | "scripted";
      };

      const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);

      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            direction: "out",
            text: data.reply as string,
            meta: `${sentTime} • ${elapsedSec}s • ${data.mode === "llm" ? "AI reply" : data.mode === "guardrail" ? "Guardrail" : "Scripted"}`,
          },
        ]);
        setOpsSnapshot({
          timestamp: data.timestamp ?? `${sentTime} • Demo reply`,
          badges:
            data.badges && data.badges.length > 0
              ? data.badges
              : [
                  { text: "GROUNDED: Sample SOP", tone: "green" },
                  { text: "Demo reply", tone: "blue" },
                ],
          ragContext: data.ragContext ?? fallbackStep.ragContext,
          ownerAlert:
            data.ownerAlert ??
            `Sample alert: handled "${trimmed.slice(0, 60)}..."`,
        });
        trackConciergeEvent(
          "concierge_message_sent",
          {
            domain: mergedConfig.domain,
            niche: currentNiche,
            step: activeStep,
            mode: "api",
          },
          onAnalyticsEvent
        );
        return;
      }

      throw new Error("Missing reply field");
    } catch {
      const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);
      const local = evaluateLocalFallback(currentNiche, trimmed, fallbackStep);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-fb-${Date.now()}`,
          direction: "out",
          text: local.botReply,
          meta: `${sentTime} • ${elapsedSec}s • Local`,
        },
      ]);
      setOpsSnapshot(local.snapshot);
      trackConciergeEvent(
        "concierge_message_sent",
        {
          domain: mergedConfig.domain,
          niche: currentNiche,
          step: activeStep,
          mode: "local_fallback",
        },
        onAnalyticsEvent
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section
      className={`mx-auto max-w-[1140px] overflow-hidden rounded-2xl border font-sans transition-colors duration-200 ${
        isLight
          ? "border-slate-300 bg-white text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.12)]"
          : "border-slate-400/15 bg-[#111827] text-slate-50 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
      } ${className}`.trim()}
      aria-label={`${mergedConfig.brandName} Revenue Concierge interactive demo with sample businesses`}
    >
      {/* Top Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${
          isLight
            ? "border-slate-200 bg-slate-50"
            : "border-slate-400/15 bg-[#0f172a]/90"
        }`}
      >
        <div className="flex items-center gap-2.5 text-[0.92rem] font-bold tracking-[0.02em]">
          <span
            className="h-[9px] w-[9px] shrink-0 rounded-full bg-emerald-500 shadow-[0_0_12px_#22c55e]"
            aria-hidden="true"
          />
          <span>REVENUE CONCIERGE • INTERACTIVE DEMO</span>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Industry niche selector"
        >
          <span
            className={`mr-1.5 text-xs font-semibold uppercase tracking-[0.05em] ${
              isLight ? "text-slate-500" : "text-slate-400"
            }`}
          >
            Niche:
          </span>
          {NICHE_OPTIONS.map((item) => {
            const isActive = currentNiche === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectNiche(item.key)}
                className={`cursor-pointer rounded-lg border px-3 py-[7px] text-[0.8rem] font-semibold transition-all duration-150 ${
                  isActive
                    ? "border-sky-400 bg-sky-400 text-sky-950"
                    : isLight
                      ? "border-slate-300 bg-white text-slate-800 hover:border-slate-400"
                      : "border-slate-400/15 bg-slate-800 text-slate-50 hover:border-slate-50/35"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 ${
          isLight
            ? "border-slate-200 bg-slate-100/80"
            : "border-slate-400/15 bg-[#111827]/70"
        }`}
      >
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Conversation flow beat"
        >
          <span
            className={`mr-1.5 text-xs font-semibold uppercase tracking-[0.05em] ${
              isLight ? "text-slate-500" : "text-slate-400"
            }`}
          >
            Flow Beat:
          </span>
          {FLOW_BEAT_LABELS.map((label, idx) => {
            const isActive = activeStep === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleSelectStep(idx)}
                className={`cursor-pointer rounded-lg border px-3 py-[7px] text-[0.8rem] font-semibold transition-all duration-150 ${
                  isActive
                    ? "border-emerald-500 bg-emerald-500 text-emerald-950"
                    : isLight
                      ? "border-slate-300 bg-white text-slate-800 hover:border-slate-400"
                      : "border-slate-400/15 bg-slate-800 text-slate-50 hover:border-slate-50/35"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Toggle light or dark demo theme"
            className={`cursor-pointer rounded-lg border px-3 py-[7px] text-[0.8rem] font-semibold transition-all duration-150 ${
              isLight
                ? "border-slate-300 bg-white text-slate-800 hover:border-slate-400"
                : "border-slate-400/15 bg-slate-800 text-slate-50 hover:border-slate-50/35"
            }`}
          >
            {isLight ? "🌙 Dark Mode" : "☀️ Light Mode"}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className={`cursor-pointer rounded-lg border px-3 py-[7px] text-[0.8rem] font-semibold transition-all duration-150 ${
              isLight
                ? "border-slate-300 bg-white text-slate-800 hover:border-slate-400"
                : "border-slate-400/15 bg-slate-800 text-slate-50 hover:border-slate-50/35"
            }`}
          >
            Reset Thread
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* WhatsApp Pane */}
        <div
          className={`flex min-h-[520px] flex-col border-b lg:border-b-0 lg:border-r ${
            isLight
              ? "border-slate-200 bg-[#efeae2]"
              : "border-slate-400/15 bg-[#0b141a]"
          }`}
        >
          <div
            className={`flex items-center justify-between gap-2.5 border-b px-[18px] py-3.5 ${
              isLight
                ? "border-slate-200 bg-[#f0f2f5] text-slate-900"
                : "border-white/[0.06] bg-[#111b21] text-slate-50"
            }`}
          >
            <div>
              <div className="text-[0.9rem] font-semibold">
                {nicheData.contactLabel}
              </div>
              <div
                className={`text-[0.76rem] ${
                  isLight ? "text-slate-600" : "text-slate-400"
                }`}
              >
                {opsSnapshot.timestamp}
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                BADGE_CLASSES[theme].green
              }`}
            >
              Demo · sample data
            </span>
          </div>

          <div
            ref={chatLogRef}
            aria-live="polite"
            className="flex max-h-[340px] flex-1 flex-col gap-3 overflow-y-auto p-[18px]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.direction === "in"
                    ? isLight
                      ? "max-w-[85%] self-start rounded-xl rounded-tl-[2px] bg-white px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-slate-900 shadow-xs"
                      : "max-w-[85%] self-start rounded-xl rounded-tl-[2px] bg-[#1f2c34] px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-slate-50"
                    : isLight
                      ? "max-w-[85%] self-end rounded-xl rounded-tr-[2px] bg-[#d9fdd3] px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-slate-900 shadow-xs"
                      : "max-w-[85%] self-end rounded-xl rounded-tr-[2px] bg-[#005c4b] px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-slate-50"
                }
              >
                <div>{msg.text}</div>
                <div
                  className={`mt-1 text-right text-[0.7rem] ${
                    isLight ? "text-slate-500" : "text-slate-50/65"
                  }`}
                >
                  {msg.meta}
                </div>
              </div>
            ))}
            {isSending && (
              <div
                className={`max-w-[85%] self-end rounded-xl rounded-tr-[2px] px-3.5 py-2 text-xs ${
                  isLight
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-[#005c4b]/70 text-emerald-100"
                }`}
              >
                Checking SOP &amp; policy guardrails…
              </div>
            )}
          </div>

          {/* Preset Prompt Chips */}
          <div
            className={`flex flex-wrap gap-2 border-t px-4 pt-3 pb-2 ${
              isLight
                ? "border-slate-200 bg-[#f0f2f5]"
                : "border-white/[0.06] bg-[#111b21]"
            }`}
          >
            {nicheData.chips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleSelectStep(chip.step)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-[0.78rem] transition-colors duration-150 ${
                  isLight
                    ? "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                    : "border-slate-400/20 bg-[#1d2b34] text-slate-200 hover:bg-[#263945]"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Free-Text Message Composer */}
          <form
            onSubmit={handleSendMessage}
            className={`flex items-center gap-2 px-4 pb-4 pt-1 ${
              isLight ? "bg-[#f0f2f5]" : "bg-[#111b21]"
            }`}
          >
            <input
              type="text"
              maxLength={500}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Type a custom test message (price, discount, slot, SLA)..."
              aria-label="Type a custom test message"
              disabled={isSending}
              className={`flex-1 rounded-lg border px-3 py-2 text-[0.84rem] outline-none transition-colors focus:border-emerald-500 disabled:opacity-60 ${
                isLight
                  ? "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
                  : "border-slate-400/20 bg-[#1d2b34] text-slate-50 placeholder-slate-400"
              }`}
            />
            <button
              type="submit"
              disabled={isSending || !draftText.trim()}
              className="cursor-pointer rounded-lg bg-emerald-500 px-3.5 py-2 text-[0.82rem] font-bold text-emerald-950 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Send
            </button>
          </form>
        </div>

        {/* Ops & Guardrails Pane */}
        <div
          className={`flex flex-col gap-3.5 p-5 ${
            isLight ? "bg-slate-50" : "bg-[#0f172a]"
          }`}
        >
          <div
            className={`rounded-xl border px-4 py-3.5 ${
              isLight
                ? "border-slate-200 bg-white"
                : "border-slate-400/15 bg-[#111827]/85"
            }`}
          >
            <div
              className={`mb-1.5 text-[0.72rem] uppercase tracking-[0.06em] ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}
            >
              Deterministic Guardrails &amp; Grounding
            </div>
            <div className="flex flex-wrap gap-2">
              {opsSnapshot.badges.map((b) => (
                <span
                  key={b.text}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    BADGE_CLASSES[theme][b.tone]
                  }`}
                >
                  {b.text}
                </span>
              ))}
            </div>
          </div>

          <div
            className={`rounded-xl border px-4 py-3.5 ${
              isLight
                ? "border-slate-200 bg-white"
                : "border-slate-400/15 bg-[#111827]/85"
            }`}
          >
            <div
              className={`mb-1.5 text-[0.72rem] uppercase tracking-[0.06em] ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}
            >
              Retrieved SOP &amp; Policy Context
            </div>
            <div
              className={`text-[0.84rem] leading-relaxed ${
                isLight ? "text-slate-700" : "text-slate-300"
              }`}
            >
              {opsSnapshot.ragContext}
            </div>
          </div>

          <div
            className={`rounded-xl border px-4 py-3.5 ${
              isLight
                ? "border-slate-200 bg-white"
                : "border-slate-400/15 bg-[#111827]/85"
            }`}
          >
            <div
              className={`mb-1.5 text-[0.72rem] uppercase tracking-[0.06em] ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}
            >
              Owner notification (sample)
            </div>
            <div
              className={`rounded-lg border-l-[3px] border-emerald-500 px-3.5 py-3 text-[0.84rem] leading-relaxed ${
                isLight
                  ? "bg-emerald-50 text-emerald-950"
                  : "bg-emerald-500/[0.07] text-emerald-100"
              }`}
            >
              {opsSnapshot.ownerAlert}
            </div>
          </div>

          <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
            <a
              href={auditHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleAuditClick}
              className="flex-1 rounded-[10px] bg-emerald-500 px-4 py-[11px] text-center text-[0.86rem] font-bold text-emerald-950 no-underline transition-opacity hover:opacity-95"
            >
              Request a 15-min revenue audit
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className={`flex-1 rounded-[10px] border px-4 py-[11px] text-center text-[0.86rem] font-semibold no-underline transition-colors ${
                isLight
                  ? "border-sky-600/40 bg-white text-sky-900 hover:bg-sky-50"
                  : "border-sky-400/45 bg-transparent text-slate-50 hover:bg-sky-400/10"
              }`}
            >
              Talk to us on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RevenueConciergeDemo;
