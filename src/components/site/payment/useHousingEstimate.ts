import { useMemo } from "react";
import { useFinanceSettings } from "@/lib/finance/store";
import { reconcileDisplay } from "@/lib/finance/engine";
import {
  defaultScenario,
  resolvePayment,
  type FinanceSubject,
  type ResolvedPayment,
} from "@/lib/finance/resolve";

/** Default-scenario estimate for cards and previews — same engine as detail pages. */
export function useHousingEstimate(subject: FinanceSubject | null): {
  resolved: ResolvedPayment | null;
  total: number;
} {
  const { settings, ready } = useFinanceSettings();
  return useMemo(() => {
    if (!subject || !ready || !subject.price) return { resolved: null, total: 0 };
    const resolved = resolvePayment(subject, defaultScenario(subject, settings), settings, new Date());
    return { resolved, total: reconcileDisplay(resolved.result).total };
  }, [subject, ready, settings]);
}
