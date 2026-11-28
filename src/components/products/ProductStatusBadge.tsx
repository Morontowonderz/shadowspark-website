import type { ProductStatus } from "@/lib/products";
import { cn } from "@/lib/utils";

const statusClassName: Record<ProductStatus, string> = {
  Live: "border-[#1ABC9C]/40 bg-[#1ABC9C]/10 text-[#1ABC9C]",
  Pilot: "border-[#FF6F3C]/40 bg-[#FF6F3C]/10 text-[#FF6F3C]",
  "In development": "border-sky-400/30 bg-sky-400/10 text-sky-300",
  Prototype: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  Experimental: "border-slate-500/40 bg-slate-500/10 text-slate-300",
};

/** Small pill that states how far along a product is. */
export function ProductStatusBadge({
  status,
  className,
}: {
  status: ProductStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
        statusClassName[status],
        className,
      )}
    >
      {status === "Live" && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-[#1ABC9C]"
        />
      )}
      {status}
    </span>
  );
}
