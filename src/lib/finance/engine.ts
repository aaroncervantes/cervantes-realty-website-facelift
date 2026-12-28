import type { FinanceSettings } from "./settings";
import type { Coverage, Frequency, LoanProgram } from "./types";

/**
 * The one monthly-cost calculation used by every payment surface.
 * Pure and deterministic: no rounding until display, no hidden defaults.
 * A cost with an unknown amount is reported as missing — never as $0.
 */

export type LineGroup = "mi" | "tax" | "assessment" | "insurance" | "hoa" | "other";

export interface AssessmentInput {
  coverage: Coverage;
  items: { id: string; label: string; annualAmount: number | null; kind?: string }[];
}

export type TaxInput =
  | {
      mode: "itemized";
      adValoremRatePercent: number | null;
      /** Post-purchase taxable value; null/undefined = purchase price proxy. */
      taxableValue?: number | null;
      assessments: AssessmentInput;
    }
  | {
      mode: "combined";
      combinedRatePercent?: number | null;
      combinedAnnualAmount?: number | null;
      includedAssessmentIds: string[];
      coverageConfirmed: boolean;
      assessments: AssessmentInput;
    };

export interface InsuranceInput {
  annualAmount?: number | null;
  annualRatePercent?: number | null;
}

export interface DuesInput {
  coverage: Coverage;
  items: {
    id: string;
    label: string;
    amount: number | null;
    amountHigh?: number | null;
    frequency: Frequency;
  }[];
}

export interface PaymentInput {
  price: number;
  downPayment: number;
  program: LoanProgram;
  termYears: number;
  /** Contractual note rate (never APR). */
  noteRatePercent: number;
  /** Finance FHA UFMIP / VA funding fee into the loan (default true). */
  financeUpfrontFee?: boolean;
  vaFirstUse?: boolean;
  vaExempt?: boolean;
  /** Conventional PMI annual % of loan; null = unknown (reported missing when required). */
  pmiAnnualPercent?: number | null;
  tax: TaxInput;
  insurance: InsuranceInput;
  dues: DuesInput;
  other?: { id: string; label: string; monthly: number | null }[];
  /** Line groups the buyer chose to leave out. */
  exclude?: LineGroup[];
  rules: FinanceSettings;
  limits?: { year: number; conforming?: number; fha?: number } | null;
}

export interface PaymentLine {
  key: string;
  group: LineGroup;
  /** Record-provided label (dues/assessment names); UI localizes groups. */
  label?: string;
  /** For assessments: mello_roos | cfd | special | other. */
  kind?: string;
  monthly: number;
  missing: boolean;
  excluded: boolean;
  /** Ranged dues: the estimate uses the upper end. */
  range?: { low: number; high: number };
}

export type PaymentWarning =
  | { code: "below_min_down"; program: LoanProgram; minPercent: number }
  | { code: "exceeds_conforming"; limit: number; year: number }
  | { code: "exceeds_fha_limit"; limit: number; year: number }
  | { code: "no_county_limits" }
  | { code: "combined_coverage_unclear" }
  | { code: "range_used" }
  | { code: "jumbo_down_low"; downPercent: number };

export interface PaymentResult {
  valid: boolean;
  errors: ("price" | "rate" | "term" | "down")[];
  price: number;
  downPayment: number;
  downPercent: number;
  program: LoanProgram;
  baseLoan: number;
  upfrontFeePercent: number;
  upfrontFee: number;
  financedFee: number;
  cashFee: number;
  loanAmount: number;
  ltvPercent: number;
  miAnnualPercent: number | null;
  monthlyPI: number;
  lines: PaymentLine[];
  /** P&I plus every included, known line. */
  monthlyTotal: number;
  isSubtotal: boolean;
  missing: PaymentLine[];
  excluded: PaymentLine[];
  warnings: PaymentWarning[];
  paymentCount: number;
  totalInterest: number;
  /** How long FHA annual MIP is charged. Null when the loan is not FHA. */
  mipDuration: "eleven_years" | "mortgage_term" | null;
}

const PERIODS: Record<Frequency, number> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
};

export function toMonthly(amount: number, frequency: Frequency): number {
  return amount / PERIODS[frequency];
}

/** Level fixed-rate payment on `principal`. Handles zero interest. */
export function amortizedPayment(
  principal: number,
  annualRatePercent: number,
  termYears: number,
): number {
  const n = Math.round(termYears * 12);
  if (!(principal > 0) || n <= 0) return 0;
  const r = annualRatePercent / 100 / 12;
  if (r === 0) return principal / n;
  const f = Math.pow(1 + r, n);
  return (principal * r * f) / (f - 1);
}

function finite(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

function fhaAnnualMip(
  rules: FinanceSettings["fha"],
  baseLoan: number,
  ltvPercent: number,
  termYears: number,
): number {
  const bucket = termYears <= 15 ? 15 : 30;
  const above = baseLoan > rules.mipThreshold;
  const rows = rules.mipTable
    .filter((r) => r.maxTermYears === bucket && r.aboveThreshold === above)
    .sort((a, b) => a.maxLtvPercent - b.maxLtvPercent);
  const row = rows.find((r) => ltvPercent <= r.maxLtvPercent + 1e-9);
  return row ? row.annualPercent : rows[rows.length - 1]?.annualPercent ?? 0;
}

function vaFeePercent(
  rules: FinanceSettings["va"],
  downPercent: number,
  firstUse: boolean,
): number {
  const table = firstUse ? rules.firstUse : rules.subsequentUse;
  if (downPercent >= 10) return table.from10;
  if (downPercent >= 5) return table.from5;
  return table.under5;
}

function assessmentLines(
  a: AssessmentInput,
  skipIds: Set<string>,
  treatUnknownAsNone: boolean,
): PaymentLine[] {
  if (a.coverage === "none") return [];
  if (a.coverage === "unknown") {
    if (treatUnknownAsNone) return [];
    return [
      { key: "assessments", group: "assessment", monthly: 0, missing: true, excluded: false },
    ];
  }
  const out: PaymentLine[] = [];
  for (const item of a.items) {
    if (skipIds.has(item.id)) continue;
    const known = finite(item.annualAmount) && item.annualAmount >= 0;
    out.push({
      key: `assess:${item.id}`,
      group: "assessment",
      label: item.label,
      kind: item.kind,
      monthly: known ? (item.annualAmount as number) / 12 : 0,
      missing: !known,
      excluded: false,
    });
  }
  return out;
}

export function calculatePayment(input: PaymentInput): PaymentResult {
  const errors: PaymentResult["errors"] = [];
  const warnings: PaymentWarning[] = [];
  const rules = input.rules;
  const price = finite(input.price) ? input.price : NaN;
  if (!(price > 0)) errors.push("price");
  if (!finite(input.noteRatePercent) || input.noteRatePercent < 0 || input.noteRatePercent > 30)
    errors.push("rate");
  if (!finite(input.termYears) || input.termYears <= 0 || input.termYears > 40)
    errors.push("term");
  if (!finite(input.downPayment) || input.downPayment < 0) errors.push("down");

  const safePrice = price > 0 ? price : 0;
  const isCash =
    input.program === "cash" || (finite(input.downPayment) && input.downPayment >= safePrice);
  const program: LoanProgram = isCash ? "cash" : input.program;
  const downPayment = isCash
    ? safePrice
    : Math.min(safePrice, Math.max(0, finite(input.downPayment) ? input.downPayment : 0));
  const downPercent = safePrice > 0 ? (downPayment / safePrice) * 100 : 0;
  const baseLoan = Math.max(0, safePrice - downPayment);
  const ltvPercent = safePrice > 0 ? (baseLoan / safePrice) * 100 : 0;
  const finance = input.financeUpfrontFee !== false;

  let upfrontFeePercent = 0;
  let miAnnualPercent: number | null = 0;
  let miMissing = false;

  if (program === "fha") {
    upfrontFeePercent = rules.fha.upfrontPercent;
    miAnnualPercent = fhaAnnualMip(rules.fha, baseLoan, ltvPercent, input.termYears);
    if (downPercent + 1e-9 < rules.fha.minDownPercent)
      warnings.push({ code: "below_min_down", program, minPercent: rules.fha.minDownPercent });
    if (input.limits?.fha && baseLoan > input.limits.fha)
      warnings.push({ code: "exceeds_fha_limit", limit: input.limits.fha, year: input.limits.year });
  } else if (program === "va") {
    upfrontFeePercent = input.vaExempt
      ? 0
      : vaFeePercent(rules.va, downPercent, input.vaFirstUse !== false);
  } else if (program === "conventional") {
    if (ltvPercent > 80 + 1e-9) {
      if (finite(input.pmiAnnualPercent) && input.pmiAnnualPercent >= 0) {
        miAnnualPercent = input.pmiAnnualPercent;
      } else {
        miAnnualPercent = null;
        miMissing = true;
      }
    }
    if (downPercent + 1e-9 < rules.conventional.minDownPercent)
      warnings.push({
        code: "below_min_down",
        program,
        minPercent: rules.conventional.minDownPercent,
      });
    if (input.limits?.conforming && baseLoan > input.limits.conforming) {
      warnings.push({
        code: "exceeds_conforming",
        limit: input.limits.conforming,
        year: input.limits.year,
      });
      if (downPercent < 20 - 1e-9)
        warnings.push({ code: "jumbo_down_low", downPercent: Math.round(downPercent * 10) / 10 });
    }
  }
  if ((program === "fha" || program === "conventional") && input.limits === null)
    warnings.push({ code: "no_county_limits" });

  const upfrontFee = (baseLoan * upfrontFeePercent) / 100;
  const financedFee = finance ? upfrontFee : 0;
  const cashFee = finance ? 0 : upfrontFee;
  const loanAmount = baseLoan + financedFee;
  const paymentCount = Math.max(1, Math.round((finite(input.termYears) ? input.termYears : 30) * 12));
  const rate = errors.includes("rate") ? 0 : input.noteRatePercent;
  const monthlyPI = program === "cash" ? 0 : amortizedPayment(loanAmount, rate, paymentCount / 12);

  const lines: PaymentLine[] = [];

  if (program !== "cash" && (miMissing || (miAnnualPercent ?? 0) > 0)) {
    lines.push({
      key: "mi",
      group: "mi",
      monthly: miMissing ? 0 : (baseLoan * (miAnnualPercent as number)) / 100 / 12,
      missing: miMissing,
      excluded: false,
    });
  }

  const tax = input.tax;
  if (tax.mode === "itemized") {
    const taxable =
      finite(tax.taxableValue) && tax.taxableValue > 0 ? tax.taxableValue : safePrice;
    const known = finite(tax.adValoremRatePercent) && tax.adValoremRatePercent >= 0;
    lines.push({
      key: "tax",
      group: "tax",
      monthly: known ? (taxable * (tax.adValoremRatePercent as number)) / 100 / 12 : 0,
      missing: !known,
      excluded: false,
    });
    lines.push(...assessmentLines(tax.assessments, new Set(), false));
  } else {
    let monthly = 0;
    let known = false;
    if (finite(tax.combinedAnnualAmount) && tax.combinedAnnualAmount >= 0) {
      monthly = tax.combinedAnnualAmount / 12;
      known = true;
    } else if (finite(tax.combinedRatePercent) && tax.combinedRatePercent >= 0) {
      monthly = (safePrice * tax.combinedRatePercent) / 100 / 12;
      known = true;
    }
    lines.push({ key: "tax", group: "tax", monthly, missing: !known, excluded: false });
    if (!tax.coverageConfirmed) warnings.push({ code: "combined_coverage_unclear" });
    lines.push(
      ...assessmentLines(
        tax.assessments,
        new Set(tax.includedAssessmentIds),
        tax.coverageConfirmed,
      ),
    );
  }

  const ins = input.insurance;
  if (finite(ins.annualAmount) && ins.annualAmount >= 0) {
    lines.push({ key: "ins", group: "insurance", monthly: ins.annualAmount / 12, missing: false, excluded: false });
  } else if (finite(ins.annualRatePercent) && ins.annualRatePercent >= 0) {
    lines.push({
      key: "ins",
      group: "insurance",
      monthly: (safePrice * ins.annualRatePercent) / 100 / 12,
      missing: false,
      excluded: false,
    });
  } else {
    lines.push({ key: "ins", group: "insurance", monthly: 0, missing: true, excluded: false });
  }

  const dues = input.dues;
  if (dues.coverage === "unknown") {
    lines.push({ key: "hoa", group: "hoa", monthly: 0, missing: true, excluded: false });
  } else if (dues.coverage === "listed") {
    for (const d of dues.items) {
      const low = finite(d.amount) && d.amount >= 0 ? d.amount : null;
      const high = finite(d.amountHigh) && d.amountHigh >= 0 ? d.amountHigh : null;
      const use = high ?? low;
      const line: PaymentLine = {
        key: `hoa:${d.id}`,
        group: "hoa",
        label: d.label,
        monthly: use === null ? 0 : toMonthly(use, d.frequency),
        missing: use === null,
        excluded: false,
      };
      if (high !== null && low !== null && high !== low) {
        line.range = { low: toMonthly(low, d.frequency), high: toMonthly(high, d.frequency) };
        warnings.push({ code: "range_used" });
      }
      lines.push(line);
    }
  }

  for (const o of input.other || []) {
    const known = finite(o.monthly) && o.monthly >= 0;
    lines.push({
      key: `other:${o.id}`,
      group: "other",
      label: o.label,
      monthly: known ? (o.monthly as number) : 0,
      missing: !known,
      excluded: false,
    });
  }

  const exclude = new Set(input.exclude || []);
  for (const l of lines) if (exclude.has(l.group)) l.excluded = true;

  const counted = lines.filter((l) => !l.excluded && !l.missing);
  const monthlyTotal = monthlyPI + counted.reduce((s, l) => s + l.monthly, 0);
  const missing = lines.filter((l) => l.missing && !l.excluded);
  const excluded = lines.filter((l) => l.excluded);

  return {
    valid: errors.length === 0,
    errors,
    price: safePrice,
    downPayment,
    downPercent,
    program,
    baseLoan,
    upfrontFeePercent,
    upfrontFee,
    financedFee,
    cashFee,
    loanAmount,
    ltvPercent,
    miAnnualPercent,
    monthlyPI,
    lines,
    monthlyTotal,
    isSubtotal: missing.length > 0 || excluded.length > 0,
    missing,
    excluded,
    warnings,
    paymentCount,
    mipDuration:
      program === "fha"
        ? ltvPercent <= 90 + 1e-9
          ? "eleven_years"
          : "mortgage_term"
        : null,
    totalInterest: Math.max(0, monthlyPI * paymentCount - loanAmount),
  };
}

/**
 * Whole-dollar display values that add up exactly to the rounded total
 * (largest-remainder), so the visible breakdown always reconciles.
 */
export function reconcileDisplay(result: PaymentResult): {
  pi: number;
  lines: Record<string, number>;
  total: number;
} {
  const parts = [
    { key: "__pi", value: result.monthlyPI },
    ...result.lines
      .filter((l) => !l.excluded && !l.missing)
      .map((l) => ({ key: l.key, value: l.monthly })),
  ];
  const total = Math.round(result.monthlyTotal);
  const floors = parts.map((p) => ({ ...p, floor: Math.floor(p.value), rem: p.value - Math.floor(p.value) }));
  let diff = total - floors.reduce((s, p) => s + p.floor, 0);
  const order = [...floors].sort((a, b) => b.rem - a.rem);
  const bump = new Set<string>();
  for (const p of order) {
    if (diff <= 0) break;
    bump.add(p.key);
    diff -= 1;
  }
  const out: Record<string, number> = {};
  for (const p of floors) out[p.key] = p.floor + (bump.has(p.key) ? 1 : 0);
  const { __pi, ...lines } = out;
  return { pi: __pi ?? 0, lines, total };
}
