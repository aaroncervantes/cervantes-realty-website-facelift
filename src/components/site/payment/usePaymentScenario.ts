import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFinanceSettings } from "@/lib/finance/store";
import {
  defaultFinancing,
  defaultScenario,
  resolvePayment,
  type FinanceSubject,
  type ResolvedPayment,
  type Scenario,
} from "@/lib/finance/resolve";
import {
  decodeScenario,
  encodeScenario,
  mergeScenario,
  shouldPersistScenarioUrl,
  stripScenario,
} from "@/lib/finance/scenarioUrl";
import type { FinanceSettings } from "@/lib/finance/settings";

export interface PaymentScenarioState {
  subject: FinanceSubject | null;
  scenario: Scenario;
  setScenario: (next: Scenario) => void;
  update: (patch: Partial<Scenario>) => void;
  reset: () => void;
  resolved: ResolvedPayment | null;
  settings: FinanceSettings;
  ready: boolean;
  today: Date;
  isDefault: boolean;
  /** Query string that reproduces this scenario on /calculator or /compare. */
  shareQuery: string;
}

function sameScenario(a: Scenario, b: Scenario): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function initialFor(
  subject: FinanceSubject | null,
  params: URLSearchParams,
  syncUrl: boolean,
  settings: FinanceSettings,
): Scenario {
  const base = defaultScenario(subject, settings);
  if (!syncUrl || !subject) return base;
  const decoded = decodeScenario(params);
  if (!decoded.hasScenario) return base;
  const refMatches =
    decoded.ref === subject.ref || (decoded.ref === null && subject.ref === "example");
  if (!refMatches) return base;
  const merged = mergeScenario(base, decoded.partial);
  if (merged.planId && !subject.financials.plans?.some((p) => p.id === merged.planId))
    merged.planId = null;
  return merged;
}

/**
 * Re-apply the price-based default financing (plan price, buyer price edit)
 * until the buyer has chosen a program or down payment themselves.
 */
function reevaluate(
  subject: FinanceSubject | null,
  s: Scenario,
  prevPlanId: string | null,
  settings: FinanceSettings,
): Scenario {
  if (!subject || subject.financials.defaults?.program || subject.financials.defaults?.downPercent)
    return s;
  let next = s;
  if (s.planId !== prevPlanId) next = { ...next, financingChosen: false };
  if (next.financingChosen) return next;
  const price =
    typeof next.edits.price === "number" && next.edits.price > 0
      ? next.edits.price
      : subject.financials.plans?.find((p) => p.id === next.planId)
        ? (subject.financials.plans.find((p) => p.id === next.planId)!.price.value ?? 0) +
          (subject.financials.plans.find((p) => p.id === next.planId)!.lotPremium ?? 0) +
          (subject.financials.plans.find((p) => p.id === next.planId)!.options ?? 0)
        : subject.price ?? 0;
  const d = defaultFinancing({ ...subject, price }, price, settings, new Date());
  if (d.program === next.program && d.downPercent === next.downValue && next.downMode === "percent") return next;
  return { ...next, program: d.program, downMode: "percent", downValue: d.downPercent, offerId: null };
}

/**
 * One scenario per property: buyer edits live here (and optionally in the
 * URL) and are discarded when the property changes.
 */
export function usePaymentScenario(
  subject: FinanceSubject | null,
  { syncUrl = false }: { syncUrl?: boolean } = {},
): PaymentScenarioState {
  const { settings, ready } = useFinanceSettings();
  const [params, setParams] = useSearchParams();
  const [scenario, setScenarioState] = useState<Scenario>(() =>
    initialFor(subject, params, syncUrl, settings),
  );
  const settingsArrived = useRef(ready);
  const ref = subject?.ref ?? null;
  const [scenarioRef, setScenarioRef] = useState(ref);

  // Reset before paint when the property changes. An effect runs too late:
  // the first paint still holds the previous scenario (often the empty-subject
  // conventional default), and URL sync would write that onto this home.
  if (ref !== scenarioRef) {
    setScenarioRef(ref);
    setScenarioState(initialFor(subject, params, syncUrl, settings));
  }

  // Saved settings can arrive after first paint; recompute an untouched default once.
  useEffect(() => {
    if (settingsArrived.current || !ready) return;
    settingsArrived.current = true;
    setScenarioState((cur) =>
      sameScenario(cur, defaultScenario(subject, settings)) ? initialFor(subject, params, syncUrl, settings) : cur,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const isDefault = useMemo(
    () => {
      const d = defaultScenario(subject, settings);
      // financingChosen is bookkeeping, not part of the visible scenario.
      return sameScenario({ ...scenario, financingChosen: false }, d);
    },
    [scenario, subject, settings],
  );

  const shareQuery = useMemo(
    () => encodeScenario(subject?.ref ?? null, scenario).toString(),
    [subject?.ref, scenario],
  );

  useEffect(() => {
    // Wait until settings are loaded and this scenario belongs to the property
    // now on screen. Writing earlier can freeze the wrong loan in the URL.
    if (!syncUrl || !subject || !ready || scenarioRef !== ref) return;
    const current = params.toString();
    const next = stripScenario(params);
    if (shouldPersistScenarioUrl(subject.kind, isDefault))
      encodeScenario(subject.ref, scenario).forEach((v, k) => next.set(k, v));
    if (next.toString() !== current) setParams(next, { replace: true, preventScrollReset: true });
  }, [syncUrl, subject, ready, scenarioRef, ref, scenario, isDefault, params, setParams]);

  const today = useMemo(() => new Date(), []);
  const resolved = useMemo(
    () => (subject && ready ? resolvePayment(subject, scenario, settings, today) : null),
    [subject, ready, scenario, settings, today],
  );

  const setScenario = useCallback((next: Scenario) => setScenarioState(next), []);
  const update = useCallback(
    (patch: Partial<Scenario>) =>
      setScenarioState((s) => {
        const chosen =
          patch.financingChosen ??
          (patch.program !== undefined || patch.downValue !== undefined || patch.downMode !== undefined
            ? true
            : s.financingChosen);
        const next = { ...s, ...patch, financingChosen: chosen };
        return reevaluate(subject, next, s.planId, settings);
      }),
    [subject, settings],
  );
  const reset = useCallback(() => setScenarioState(defaultScenario(subject, settings)), [subject, settings]);

  return {
    subject,
    scenario,
    setScenario,
    update,
    reset,
    resolved,
    settings,
    ready,
    today,
    isDefault,
    shareQuery,
  };
}
