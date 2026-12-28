import { reconcileDisplay } from "@/lib/finance/engine";
import { fill } from "@/lib/i18n";
import { formatCurrency } from "@/lib/mortgage";
import { useFinanceCopy } from "@/lib/finance/copy";
import type { PaymentScenarioState } from "./usePaymentScenario";
import { formatRatePercent } from "@/lib/finance/rates";

/** One-line scenario under the mobile total: "20% down · Conventional · 30-yr · 6.30%". */
export function useScenarioLine(state: PaymentScenarioState): string {
  const { c } = useFinanceCopy();
  const r = state.resolved;
  if (!r) return "";
  if (r.result.program === "cash") return c.programs.cash;
  return fill(c.summary, {
    down: `${Math.round(r.result.downPercent * 10) / 10}%`,
    program: c.programs[r.result.program],
    term: r.input.termYears,
    rate: formatRatePercent(r.rate.used),
  });
}

/** Mobile-only bottom bar so the estimate is visible above the fold. */
export function MobileEstimateBar({
  state,
  targetId,
  cta,
}: {
  state: PaymentScenarioState;
  targetId: string;
  cta?: { href: string; label: string; external?: boolean };
}) {
  const { c } = useFinanceCopy();
  const line = useScenarioLine(state);
  const r = state.resolved;
  if (!r) return null;
  const total = reconcileDisplay(r.result).total;
  return (
    <div
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur border-t border-gray-200 px-4 py-2.5 flex items-center justify-between gap-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)]"
      data-testid="mobile-estimate-bar"
    >
      <a href={`#${targetId}`} className="min-w-0">
        <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-gray-400">
          {r.result.isSubtotal ? c.subtotal : c.housingCost}
        </span>
        <span className="block font-serif text-lg font-bold leading-tight text-[#1a1a1a] tabular-nums">
          {formatCurrency(total)}
          <span className="text-xs font-semibold text-gray-400">/{c.mo}</span>
        </span>
        <span className="block truncate text-[10px] text-gray-500">{line}</span>
      </a>
      {cta && (
        <a
          href={cta.href}
          {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="shrink-0 bg-[#c9a84c] text-white px-4 py-3 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
        >
          {cta.label}
        </a>
      )}
    </div>
  );
}
