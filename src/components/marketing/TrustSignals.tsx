import { CheckCircle2 } from "lucide-react";

import { trustSignals } from "@/lib/company";
import { cn } from "@/lib/utils";

/** The site's one set of trust statements, so every page says the same verifiable things. */
export function TrustSignals({ className }: { className?: string }) {
  return (
    <ul
      aria-label="Why you can trust ShadowSpark"
      className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-5", className)}
    >
      {trustSignals.map((signal) => (
        <li key={signal.title} className="flex gap-3">
          <CheckCircle2
            aria-hidden="true"
            className="mt-0.5 h-5 w-5 flex-none text-[#1ABC9C]"
          />
          <div>
            <p className="text-sm font-semibold text-white">{signal.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              {signal.detail}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
