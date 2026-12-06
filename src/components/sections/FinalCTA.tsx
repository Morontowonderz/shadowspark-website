import Link from "next/link";
import { ArrowRight, FileDown } from "lucide-react";
import { BookDemoButton } from "@/components/book-demo-button";

export function FinalCTA() {
  return (
    <section className="relative overflow-hidden border-t border-slate-800 bg-slate-950 py-20 sm:py-24 lg:py-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500/5 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
          Ready to Scope Your 4-Week Lending Pilot?
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-base text-slate-400 sm:text-lg">
          Book a discovery call to review your WhatsApp loan intake, BVN/NIN KYC, and
          recovery workflows—or download the technical spec for your team.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <BookDemoButton
            location="final_cta"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-10 py-4 text-base font-bold text-slate-950 transition-colors hover:bg-amber-400"
          >
            Book a Pilot Discovery Call
            <ArrowRight className="h-5 w-5" />
          </BookDemoButton>
          <a
            href="/docs/shadowspark-pilot-architecture-spec.pdf"
            download="shadowspark-pilot-architecture-spec.pdf"
            data-analytics="final-download-pilot-spec"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-transparent px-8 py-4 text-base font-bold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-900"
          >
            <FileDown className="h-5 w-5" />
            Download Pilot Architecture Spec (PDF)
          </a>
        </div>

        <p className="mt-6 text-sm text-slate-400">
          Prefer written scope intake?{" "}
          <Link
            href="/contact"
            data-analytics="final-contact-request"
            className="font-semibold text-amber-400 underline underline-offset-4 hover:text-amber-300"
          >
            Send a message via Contact
          </Link>
          .
        </p>

        <p className="mx-auto mt-8 max-w-3xl text-xs leading-relaxed text-slate-500">
          All sandbox metrics and dashboard views reflect pilot test environments;
          production scope, pricing, and regulatory controls are confirmed in writing prior
          to rollout.
        </p>
      </div>
    </section>
  );
}
