import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFinanceSettings } from "@/lib/finance/store";
import {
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
): Scenario {
  const base = defaultScenario(subject);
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
    initialFor(subject, params, syncUrl),
  );
  const ref = subject?.ref ?? null;
  const lastRef = useRef(ref);

  useEffect(() => {
    if (lastRef.current === ref) return;
    lastRef.current = ref;
    setScenarioState(initialFor(subject, params, syncUrl));
    // Reset only when the property itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  const isDefault = useMemo(
    () => sameScenario(scenario, defaultScenario(subject)),
    [scenario, subject],
  );

  const shareQuery = useMemo(
    () => encodeScenario(subject?.ref ?? null, scenario).toString(),
    [subject?.ref, scenario],
  );

  useEffect(() => {
    if (!syncUrl || !subject) return;
    const current = params.toString();
    const next = stripScenario(params);
    if (!isDefault) encodeScenario(subject.ref, scenario).forEach((v, k) => next.set(k, v));
    if (next.toString() !== current) setParams(next, { replace: true, preventScrollReset: true });
  }, [syncUrl, subject, scenario, isDefault, params, setParams]);

  const today = useMemo(() => new Date(), []);
  const resolved = useMemo(
    () => (subject && ready ? resolvePayment(subject, scenario, settings, today) : null),
    [subject, ready, scenario, settings, today],
  );

  const setScenario = useCallback((next: Scenario) => setScenarioState(next), []);
  const update = useCallback(
    (patch: Partial<Scenario>) => setScenarioState((s) => ({ ...s, ...patch })),
    [],
  );
  const reset = useCallback(() => setScenarioState(defaultScenario(subject)), [subject]);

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
