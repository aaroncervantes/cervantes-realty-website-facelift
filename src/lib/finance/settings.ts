import type { County, LoanProgram } from "./types";

/**
 * Site-wide planning inputs (rates, benchmarks, loan-program rules).
 * Stored in `site_settings` (key = "finance") and editable in Admin; these
 * defaults apply until that row exists, so the site works before and after
 * the migration runs.
 */

export interface PlanningRate {
  program: Exclude<LoanProgram, "cash">;
  termYears: number;
  ratePercent: number;
  /** YYYY-MM-DD the rate was observed. */
  asOf: string;
  source: string;
}

export interface Benchmark {
  ratePercent: number;
  source: string;
  checkedAt: string;
  /** False until Aaron confirms the source in Admin. */
  sourceConfirmed: boolean;
}

export interface LoanLimitYear {
  year: number;
  conforming: Partial<Record<County, number>>;
  fha: Partial<Record<County, number>>;
  source: string;
  checkedAt: string;
}

export interface FhaMipRow {
  /** Term bucket. */
  maxTermYears: 15 | 30;
  /** Base loan above the threshold? */
  aboveThreshold: boolean;
  /** Upper LTV bound (percent, inclusive). 100 = no bound. */
  maxLtvPercent: number;
  annualPercent: number;
}

/** Conventional PMI planning rate for an LTV band (percent). */
export interface PmiRow {
  /** Upper LTV bound, inclusive. */
  maxLtvPercent: number;
  annualPercent: number;
}

export interface DownPaymentDefaults {
  /** Prices at or below this default to FHA at its minimum down when FHA-eligible. */
  fhaThresholdPrice: number;
  /** FHA otherwise uses its minimum down; this is that minimum. */
  fhaDownPercent: number;
  /** Above the threshold: conventional at this down payment. */
  conventionalDownPercent: number;
}

export interface FinanceSettings {
  version: 1;
  rates: PlanningRate[];
  /** Website planning preferences for the first view — not lending requirements. */
  downPaymentDefaults: DownPaymentDefaults;
  /** Rates older than this are labeled as a dated illustration, never "today's". */
  rateFreshnessDays: number;
  taxBenchmark: Benchmark;
  insuranceBenchmark: Benchmark;
  conventional: {
    minDownPercent: number;
    /**
     * Legacy flat annual PMI % of loan. Kept for saved settings; used only
     * when `pmiTable` is empty. null with an empty table = PMI pending.
     */
    pmiAnnualPercent: number | null;
    /** LTV-banded PMI planning rates. Empty = no supported estimate. */
    pmiTable: PmiRow[];
    pmiSource: string;
  };
  fha: {
    minDownPercent: number;
    upfrontPercent: number;
    mipThreshold: number;
    mipTable: FhaMipRow[];
    source: string;
    checkedAt: string;
  };
  va: {
    firstUse: { under5: number; from5: number; from10: number };
    subsequentUse: { under5: number; from5: number; from10: number };
    source: string;
    checkedAt: string;
  };
  loanLimits: LoanLimitYear[];
}

export const DEFAULT_FINANCE_SETTINGS: FinanceSettings = {
  version: 1,
  rates: [
    {
      program: "conventional",
      termYears: 30,
      ratePercent: 6.3,
      asOf: "2026-11-20",
      source:
        "Site planning rate carried over from the previous calculator — original source not recorded",
    },
  ],
  rateFreshnessDays: 7,
  taxBenchmark: {
    ratePercent: 1.1,
    source:
      "Planning benchmark: 1% Prop 13 base levy plus typical voter-approved debt. Excludes Mello-Roos/CFD and other direct assessments.",
    checkedAt: "2026-12-27",
    sourceConfirmed: false,
  },
  downPaymentDefaults: {
    fhaThresholdPrice: 700_000,
    fhaDownPercent: 3.5,
    conventionalDownPercent: 5,
  },
  insuranceBenchmark: {
    ratePercent: 0.64,
    source:
      "Planning benchmark for a detached home carried over from the previous calculator — not a quote; source not recorded",
    checkedAt: "2026-12-27",
    sourceConfirmed: false,
  },
  conventional: {
    minDownPercent: 3,
    pmiAnnualPercent: null,
    pmiTable: [
      { maxLtvPercent: 85, annualPercent: 0.38 },
      { maxLtvPercent: 90, annualPercent: 0.52 },
      { maxLtvPercent: 95, annualPercent: 0.78 },
      { maxLtvPercent: 97, annualPercent: 1.05 },
    ],
    pmiSource:
      "Planning estimate for a borrower with good credit (about 740+), based on typical published borrower-paid PMI rate cards for 30-year loans. Actual PMI depends on credit score, LTV, coverage and insurer — confirm with a lender. Use the flat rate below to replace the table, or clear both to show PMI as pending.",
  },
  fha: {
    minDownPercent: 3.5,
    upfrontPercent: 1.75,
    mipThreshold: 726_200,
    mipTable: [
      { maxTermYears: 30, aboveThreshold: false, maxLtvPercent: 95, annualPercent: 0.5 },
      { maxTermYears: 30, aboveThreshold: false, maxLtvPercent: 100, annualPercent: 0.55 },
      { maxTermYears: 30, aboveThreshold: true, maxLtvPercent: 95, annualPercent: 0.7 },
      { maxTermYears: 30, aboveThreshold: true, maxLtvPercent: 100, annualPercent: 0.75 },
      { maxTermYears: 15, aboveThreshold: false, maxLtvPercent: 90, annualPercent: 0.15 },
      { maxTermYears: 15, aboveThreshold: false, maxLtvPercent: 100, annualPercent: 0.4 },
      { maxTermYears: 15, aboveThreshold: true, maxLtvPercent: 78, annualPercent: 0.15 },
      { maxTermYears: 15, aboveThreshold: true, maxLtvPercent: 90, annualPercent: 0.4 },
      { maxTermYears: 15, aboveThreshold: true, maxLtvPercent: 100, annualPercent: 0.65 },
    ],
    source:
      "HUD Mortgagee Letter 2023-05 (effective Mar 20, 2023); Handbook 4000.1 Appendix 1.0",
    checkedAt: "2026-12-27",
  },
  va: {
    firstUse: { under5: 2.15, from5: 1.5, from10: 1.25 },
    subsequentUse: { under5: 3.3, from5: 1.5, from10: 1.25 },
    source: "VA.gov funding fee chart (effective Apr 7, 2023; page updated Dec 7, 2026)",
    checkedAt: "2026-12-27",
  },
  loanLimits: [
    {
      year: 2026,
      conforming: {
        riverside: 832_750,
        san_bernardino: 832_750,
        los_angeles: 1_249_125,
        orange: 1_249_125,
      },
      fha: {
        riverside: 690_000,
        san_bernardino: 690_000,
        los_angeles: 1_249_125,
        orange: 1_249_125,
      },
      source: "FHFA 2026 conforming limits (one-unit); HUD FHA forward limits CY2026",
      checkedAt: "2026-12-27",
    },
    {
      year: 2027,
      conforming: {
        riverside: 855_400,
        san_bernardino: 855_400,
        los_angeles: 1_283_100,
        orange: 1_283_100,
      },
      fha: {
        riverside: 690_000,
        san_bernardino: 690_000,
        los_angeles: 1_283_100,
        orange: 1_283_100,
      },
      source: "FHFA 2027 conforming limits (one-unit); HUD FHA forward limits CY2027",
      checkedAt: "2026-12-27",
    },
  ],
};

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Merge a stored settings blob over defaults; ignores malformed sections. */
export function normalizeFinanceSettings(raw: unknown): FinanceSettings {
  const d = DEFAULT_FINANCE_SETTINGS;
  if (!isObj(raw)) return d;
  const rates = Array.isArray(raw.rates)
    ? (raw.rates as PlanningRate[]).filter(
        (r) =>
          isObj(r) &&
          Number.isFinite(Number(r.ratePercent)) &&
          Number(r.ratePercent) >= 0 &&
          Number.isFinite(Number(r.termYears)) &&
          typeof r.asOf === "string",
      )
    : d.rates;
  const num = (v: unknown, fallback: number) => {
    const n = Number(v);
    return v !== null && v !== "" && Number.isFinite(n) ? n : fallback;
  };
  const bench = (v: unknown, fallback: Benchmark): Benchmark =>
    isObj(v)
      ? {
          ratePercent: num(v.ratePercent, fallback.ratePercent),
          source: typeof v.source === "string" ? v.source : fallback.source,
          checkedAt:
            typeof v.checkedAt === "string" ? v.checkedAt : fallback.checkedAt,
          sourceConfirmed: Boolean(v.sourceConfirmed),
        }
      : fallback;
  const conv = isObj(raw.conventional) ? raw.conventional : {};
  const pmi = (conv as Record<string, unknown>).pmiAnnualPercent;
  return {
    version: 1,
    rates: rates.map((r) => ({
      ...r,
      ratePercent: Number(r.ratePercent),
      termYears: Number(r.termYears),
    })),
    rateFreshnessDays: num(raw.rateFreshnessDays, d.rateFreshnessDays),
    taxBenchmark: bench(raw.taxBenchmark, d.taxBenchmark),
    insuranceBenchmark: bench(raw.insuranceBenchmark, d.insuranceBenchmark),
    downPaymentDefaults: isObj(raw.downPaymentDefaults)
      ? {
          fhaThresholdPrice: num(raw.downPaymentDefaults.fhaThresholdPrice, d.downPaymentDefaults.fhaThresholdPrice),
          fhaDownPercent: num(raw.downPaymentDefaults.fhaDownPercent, d.downPaymentDefaults.fhaDownPercent),
          conventionalDownPercent: num(raw.downPaymentDefaults.conventionalDownPercent, d.downPaymentDefaults.conventionalDownPercent),
        }
      : d.downPaymentDefaults,
    conventional: {
      minDownPercent: num(
        (conv as Record<string, unknown>).minDownPercent,
        d.conventional.minDownPercent,
      ),
      pmiAnnualPercent:
        pmi === null || pmi === undefined || pmi === ""
          ? null
          : num(pmi, NaN) >= 0
            ? Number(pmi)
            : null,
      pmiTable: Array.isArray((conv as Record<string, unknown>).pmiTable)
        ? ((conv as Record<string, unknown>).pmiTable as PmiRow[])
            .filter((r) => isObj(r) && Number.isFinite(Number(r.maxLtvPercent)) && Number.isFinite(Number(r.annualPercent)) && Number(r.annualPercent) >= 0)
            .map((r) => ({ maxLtvPercent: Number(r.maxLtvPercent), annualPercent: Number(r.annualPercent) }))
        : // A saved flat rate from before the table existed keeps working as-is.
          pmi !== null && pmi !== undefined && pmi !== ""
          ? []
          : d.conventional.pmiTable,
      pmiSource:
        typeof (conv as Record<string, unknown>).pmiSource === "string"
          ? String((conv as Record<string, unknown>).pmiSource)
          : d.conventional.pmiSource,
    },
    fha: isObj(raw.fha) ? { ...d.fha, ...(raw.fha as object) } : d.fha,
    va: isObj(raw.va) ? { ...d.va, ...(raw.va as object) } : d.va,
    loanLimits: Array.isArray(raw.loanLimits)
      ? (raw.loanLimits as LoanLimitYear[])
      : d.loanLimits,
  };
}

/** Loan limits for the calendar year of `today`, else the latest earlier year. */
export function limitsFor(
  settings: FinanceSettings,
  county: County | undefined,
  today: Date,
): { year: number; conforming?: number; fha?: number } | null {
  if (!county) return null;
  const year = today.getFullYear();
  const sorted = [...settings.loanLimits].sort((a, b) => b.year - a.year);
  const row = sorted.find((r) => r.year <= year) || sorted[sorted.length - 1];
  if (!row) return null;
  return {
    year: row.year,
    conforming: row.conforming[county],
    fha: row.fha[county],
  };
}
