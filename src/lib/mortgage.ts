/** Simple mortgage math — estimates only, not a lender quote. */

import { MORTGAGE_RATE_UPDATED } from "./site";

const envRate = Number(import.meta.env.VITE_MORTGAGE_RATE);
export const DEFAULT_RATE =
  Number.isFinite(envRate) && envRate > 0 ? envRate : 6.3;
export const DEFAULT_TERM_YEARS = 30;
export const DEFAULT_DOWN_PERCENT = 20;
/** New-homes showcase cards: FHA-minimum down + promo rate + tax/ins. */
export const NEW_HOME_DOWN_PERCENT = 3.5;
export const NEW_HOME_RATE = 4.99;
/** Typical annual FHA MIP when using 3.5% down (estimate only). */
export const FHA_MIP_ANNUAL = 0.0055;
/** Inland townhome HOA ballpark so showcase totals land near ~$4k/mo. */
export const NEW_HOME_HOA_ESTIMATE = 400;
export const TAX_RATE_ANNUAL = 0.011;
export const INSURANCE_RATE_ANNUAL = 0.0064;
/** Display defaults for annual tax / insurance % fields (1.1 and 0.64). */
export const DEFAULT_TAX_RATE_PERCENT = TAX_RATE_ANNUAL * 100;
export const DEFAULT_INSURANCE_RATE_PERCENT = INSURANCE_RATE_ANNUAL * 100;
export const RATE_UPDATED_LABEL = MORTGAGE_RATE_UPDATED;

export function parsePrice(input: string | number | undefined | null): number {
  if (typeof input === "number") return Number.isFinite(input) ? input : 0;
  if (!input) return 0;
  const n = Number(String(input).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/** Parse a free-typed money/percent draft; strips junk and leading zeros. */
export function parseNumericDraft(input: string): number {
  const cleaned = String(input).replace(/[^0-9.]/g, "");
  if (!cleaned || cleaned === ".") return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function formatWholeNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(Math.round(Math.max(0, n)));
}

export function formatPercentDraft(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return (0).toFixed(decimals);
  const fixed = Math.max(0, n).toFixed(decimals);
  return fixed.replace(/\.?0+$/, "") || "0";
}

/** Digits only (e.g. "4,161") — pair with a single-stroke `$` in UI. */
export function formatCurrencyAmount(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

export function formatCurrency(n: number, compact = false): string {
  if (!Number.isFinite(n)) return "$0";
  if (compact && Math.abs(n) >= 1_000_000) {
    return `$${(n / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(n) >= 10_000) {
    return `$${Math.round(n / 1000)}K`;
  }
  return `$${formatCurrencyAmount(n)}`;
}

export interface MortgageInput {
  price: number;
  downPayment: number;
  ratePercent: number;
  termYears: number;
  includeTaxIns?: boolean;
  /** Annual FHA-style MIP as a % of loan (e.g. 0.0055). */
  includeMip?: boolean;
  /** Fixed monthly HOA estimate layered into the total. */
  hoaMonthly?: number;
  /** Override annual property-tax rate as a decimal (default TAX_RATE_ANNUAL). */
  taxRateAnnual?: number;
  /** Override annual insurance rate as a decimal (default INSURANCE_RATE_ANNUAL). */
  insuranceRateAnnual?: number;
}

export interface MortgageResult {
  loanAmount: number;
  monthlyPI: number;
  monthlyTax: number;
  monthlyIns: number;
  monthlyMip: number;
  monthlyHoa: number;
  monthlyTotal: number;
  totalInterest: number;
  totalPaid: number;
  paymentCount: number;
}

export function calcMortgage({
  price,
  downPayment,
  ratePercent,
  termYears,
  includeTaxIns = false,
  includeMip = false,
  hoaMonthly = 0,
  taxRateAnnual = TAX_RATE_ANNUAL,
  insuranceRateAnnual = INSURANCE_RATE_ANNUAL,
}: MortgageInput): MortgageResult {
  const loanAmount = Math.max(0, price - Math.max(0, downPayment));
  const paymentCount = Math.max(1, Math.round(termYears * 12));
  const monthlyRate = ratePercent / 100 / 12;

  let monthlyPI = 0;
  if (loanAmount <= 0) {
    monthlyPI = 0;
  } else if (monthlyRate === 0) {
    monthlyPI = loanAmount / paymentCount;
  } else {
    const factor = Math.pow(1 + monthlyRate, paymentCount);
    monthlyPI = (loanAmount * monthlyRate * factor) / (factor - 1);
  }

  const taxRate = Math.max(0, taxRateAnnual);
  const insRate = Math.max(0, insuranceRateAnnual);
  const monthlyTax = includeTaxIns ? (price * taxRate) / 12 : 0;
  const monthlyIns = includeTaxIns ? (price * insRate) / 12 : 0;
  const monthlyMip = includeMip ? (loanAmount * FHA_MIP_ANNUAL) / 12 : 0;
  const monthlyHoa = Math.max(0, hoaMonthly);
  const monthlyTotal =
    monthlyPI + monthlyTax + monthlyIns + monthlyMip + monthlyHoa;
  const totalPaid = monthlyPI * paymentCount;
  const totalInterest = Math.max(0, totalPaid - loanAmount);

  return {
    loanAmount,
    monthlyPI,
    monthlyTax,
    monthlyIns,
    monthlyMip,
    monthlyHoa,
    monthlyTotal,
    totalInterest,
    totalPaid,
    paymentCount,
  };
}
