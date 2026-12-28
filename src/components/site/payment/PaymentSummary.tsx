import { useMemo } from "react";
import { fill, useLang } from "@/lib/i18n";
import { formatCurrency, formatCurrencyAmount } from "@/lib/mortgage";
import { reconcileDisplay } from "@/lib/finance/engine";
import { useFinanceCopy } from "@/lib/finance/copy";
import { missingText } from "./PaymentEstimator";
import { DollarMark } from "./controls";
import type { PaymentScenarioState } from "./usePaymentScenario";
import { formatRatePercent } from "@/lib/finance/rates";

/**
 * Compact estimate for the top of detail pages so the monthly cost is
 * visible above the fold. Reads the same scenario as the full estimator.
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
  const { t } = useLang();
  const { c } = useFinanceCopy();
  const resolved = state.resolved;
  const total = useMemo(() => (resolved ? reconcileDisplay(resolved.result).total : 0), [resolved]);
  if (!resolved) return null;
  const r = resolved.result;
  return (
    <a
      href={`#${targetId}`}
      className={`block border border-black/5 bg-white px-4 py-3 hover:border-[#c9a84c]/60 transition-colors ${className}`}
      data-testid="payment-summary-top"
    >
      <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400">
        {t.monthlyPaymentLabel}
      </span>
      <span className="cr-payment-amount mt-0.5 block text-[1.75rem] leading-none text-[#1a1a1a]" data-total={total}>
        <span className="sr-only">$</span>
        <span className="cr-payment-dollar" aria-hidden>
          <DollarMark />
        </span>
        {formatCurrencyAmount(total)}
      </span>
      <span className="mt-1 block text-[12px] leading-snug text-gray-500">
        {r.program === "cash"
          ? c.summaryCash
          : fill(t.atRateTerm, {
              rate: formatRatePercent(resolved.rate.used),
              term: state.scenario.termYears,
            })}
      </span>
      {r.missing.length > 0 && (
        <span className="mt-1 block text-[11px] leading-snug text-gray-500">
          {r.missing.map((l) => missingText(l, resolved.meta, c)).join(" · ")}
        </span>
      )}
    </a>
  );
}
