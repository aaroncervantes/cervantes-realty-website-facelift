import type { LineGroup } from "./engine";
import { TERM_OPTIONS, type BuyerEdits, type Scenario } from "./resolve";
import type { LoanProgram } from "./types";

/**
 * Versioned, validated public URL parameters for a payment scenario.
 * Only public references and loan assumptions — never contact details.
 * Anything arriving from a URL is treated as a buyer edit (unverified).
 */

export const SCENARIO_VERSION = "1";

const PROGRAM_CODES: Record<LoanProgram, string> = {
  conventional: "conv",
  fha: "fha",
  va: "va",
  cash: "cash",
};
const CODE_PROGRAMS = Object.fromEntries(
  Object.entries(PROGRAM_CODES).map(([k, v]) => [v, k]),
) as Record<string, LoanProgram>;

const GROUPS: LineGroup[] = ["mi", "tax", "assessment", "insurance", "hoa", "other"];

const EDIT_KEYS: [keyof BuyerEdits, string, number][] = [
  ["price", "e_price", 50_000_000],
  ["hoaMonthly", "e_hoa", 50_000],
  ["taxRatePercent", "e_tax", 10],
  ["assessmentsAnnual", "e_cfd", 200_000],
  ["insuranceAnnual", "e_ins", 200_000],
  ["pmiPercent", "e_pmi", 5],
];

const SCENARIO_KEYS = [
  "v",
  "home",
  "plan",
  "prog",
  "dp",
  "dpm",
  "term",
  "rate",
  "va",
  "ff",
  "offer",
  "x",
  ...EDIT_KEYS.map(([, k]) => k),
];

function fmt(n: number): string {
  return String(Math.round(n * 10000) / 10000);
}

export function encodeScenario(ref: string | null, s: Scenario): URLSearchParams {
  const p = new URLSearchParams();
  p.set("v", SCENARIO_VERSION);
  if (ref && ref !== "example") p.set("home", ref);
  if (s.planId) p.set("plan", s.planId);
  p.set("prog", PROGRAM_CODES[s.program]);
  p.set("dp", fmt(s.downValue));
  if (s.downMode === "amount") p.set("dpm", "amt");
  p.set("term", String(s.termYears));
  if (typeof s.rateOverride === "number") p.set("rate", fmt(s.rateOverride));
  if (s.program === "va")
    p.set("va", s.vaExempt ? "exempt" : s.vaFirstUse ? "first" : "subsequent");
  if (!s.financeFee) p.set("ff", "0");
  if (s.offerId) p.set("offer", s.offerId);
  if (s.exclude.length) p.set("x", s.exclude.join(","));
  for (const [key, param] of EDIT_KEYS) {
    const v = s.edits[key];
    if (typeof v === "number") p.set(param, fmt(v));
  }
  return p;
}

function bounded(raw: string | null, max: number): number | undefined {
  if (raw === null || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : undefined;
}

/** Returns only the fields present and valid; caller merges over defaults. */
export function decodeScenario(params: URLSearchParams): {
  ref: string | null;
  partial: Partial<Scenario>;
  hasScenario: boolean;
} {
  if (params.get("v") !== SCENARIO_VERSION) return { ref: null, partial: {}, hasScenario: false };
  const partial: Partial<Scenario> = {};
  const home = params.get("home");
  const ref = home && /^(listing|showcase):.{1,120}$/.test(home) ? home : null;
  const plan = params.get("plan");
  if (plan && plan.length <= 60) partial.planId = plan;
  const prog = CODE_PROGRAMS[params.get("prog") || ""];
  if (prog) partial.program = prog;
  const amountMode = params.get("dpm") === "amt";
  const dp = bounded(params.get("dp"), amountMode ? 50_000_000 : 100);
  if (dp !== undefined) {
    partial.downValue = dp;
    partial.downMode = amountMode ? "amount" : "percent";
  }
  const term = Number(params.get("term"));
  if ((TERM_OPTIONS as readonly number[]).includes(term)) partial.termYears = term;
  const rate = bounded(params.get("rate"), 20);
  if (rate !== undefined) partial.rateOverride = rate;
  const va = params.get("va");
  if (va === "exempt") {
    partial.vaExempt = true;
    partial.vaFirstUse = true;
  } else if (va === "first" || va === "subsequent") {
    partial.vaExempt = false;
    partial.vaFirstUse = va === "first";
  }
  if (params.get("ff") === "0") partial.financeFee = false;
  const offer = params.get("offer");
  if (offer && offer.length <= 60) partial.offerId = offer;
  const x = params.get("x");
  if (x) {
    const groups = x.split(",").filter((g): g is LineGroup => GROUPS.includes(g as LineGroup));
    if (groups.length) partial.exclude = Array.from(new Set(groups));
  }
  const edits: BuyerEdits = {};
  for (const [key, param, max] of EDIT_KEYS) {
    const v = bounded(params.get(param), max);
    if (v !== undefined) edits[key] = v;
  }
  if (Object.keys(edits).length) partial.edits = edits;
  return { ref, partial, hasScenario: true };
}

/**
 * Property calculators keep `home` (and the rest of the scenario) in the URL
 * even when the numbers still match that property's defaults. Otherwise a
 * default South Corona handoff is treated as "nothing to save", the query is
 * stripped, and refresh loads the generic $650,000 example.
 * A generic /calculator example still uses a clean URL until the buyer edits.
 */
export function shouldPersistScenarioUrl(
  kind: "listing" | "showcase" | "example" | null | undefined,
  isDefault: boolean,
): boolean {
  if (kind === "listing" || kind === "showcase") return true;
  return !isDefault;
}

/** Drop scenario params, keep anything else the page uses. */
export function stripScenario(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const k of SCENARIO_KEYS) next.delete(k);
  return next;
}

export function mergeScenario(base: Scenario, partial: Partial<Scenario>): Scenario {
  const chosen = partial.program !== undefined || partial.downValue !== undefined || partial.downMode !== undefined;
  return {
    ...base,
    ...partial,
    financingChosen: chosen || base.financingChosen,
    edits: { ...(partial.edits ?? {}) },
    exclude: partial.exclude ?? base.exclude,
  };
}
