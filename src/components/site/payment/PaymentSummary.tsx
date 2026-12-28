import { useMemo } from "react";
import { fill } from "@/lib/i18n";
import { formatCurrency } from "@/lib/mortgage";
import { reconcileDisplay } from "@/lib/finance/engine";
import { formatIsoDate, useFinanceCopy } from "@/lib/finance/copy";
import { formatDownPercent } from "./controls";
import { missingText } from "./PaymentEstimator";
import type { PaymentScenarioState } from "./usePaymentScenario";

/**
 * Compact estimate for the top of detail pages so the monthly cost, down
 * payment, loan type, term and rate are visible above the fold on mobile.
 * Reads the same scenario as the full estimator.
 */
export function PaymentSummary({
  state,
  targetId,
  className = "",
}: {
  state: PaymentScenarioState;
  targetId: string;
  className?: string;
}) {
  const { c, locale } = useFinanceCopy();
  const resolved = state.resolved;
  const total = useMemo(() => (resolved ? reconcileDisplay(resolved.result).total : 0), [resolved]);
  if (!resolved) return null;
  const r = resolved.result;
  const rateTag = resolved.rate.offerApplied
    ? c.rateTagOffer
    : resolved.rate.overridden
      ? c.rateTagOwn
      : fill(resolved.rate.stale ? c.rateTagStale : c.rateTagPlanning, {
          date: formatIsoDate(resolved.rate.asOf, locale),
        });
  return (
    <a
      href={`#${targetId}`}
      className={`block rounded-xl border border-black/[0.08] bg-white px-4 py-3 hover:border-[#c9a84c]/60 transition-colors ${className}`}
      data-testid="payment-summary-top"
    >
      <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400">
        {r.isSubtotal ? c.subtotal : c.housingCost}
      </span>
      <span className="mt-0.5 block font-serif text-2xl font-bold tabular-nums text-[#1a1a1a]" data-total={total}>
        {formatCurrency(total)}
        <span className="ml-1 text-sm font-semibold text-gray-400">/{c.mo}</span>
      </span>
      <span className="mt-0.5 block text-[12px] leading-snug text-gray-600">
        {r.program === "cash"
          ? c.summaryCash
          : fill(c.summary, {
              down: `${formatDownPercent(r.downPercent)}%`,
              program: c.programs[r.program],
              term: state.scenario.termYears,
              rate: resolved.rate.used.toFixed(2),
            })}
        {r.program !== "cash" && <span className="text-gray-400"> · {rateTag}</span>}
      </span>
      {r.missing.length > 0 && (
        <span className="mt-1 block text-[11px] leading-snug text-amber-800">
          {r.missing.map((l) => missingText(l, resolved.meta, c)).join(" · ")}
        </span>
      )}
      <span className="mt-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6f28]">
        {c.showBreakdown} ↓
      </span>
    </a>
  );
}
