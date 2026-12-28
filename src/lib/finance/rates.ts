import type { FinanceSettings, PlanningRate } from "./settings";
import type { FinancingOffer, LoanProgram } from "./types";
import { amortizedPayment } from "./engine";

export function parseIsoDate(s: string | undefined | null): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function daysBetween(a: Date, b: Date): number {
  const ms = 86_400_000;
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / ms);
}

export interface ResolvedRate {
  ratePercent: number | null;
  asOf: string | null;
  source: string | null;
  /** exact = program + term match; term = same program, other term; program = other program. */
  match: "exact" | "term" | "program" | "none";
  matchedProgram?: PlanningRate["program"];
  matchedTerm?: number;
  stale: boolean;
}

/** Dated planning rate for a program and term, with honest fallbacks. */
export function resolvePlanningRate(
  settings: FinanceSettings,
  program: LoanProgram,
  termYears: number,
  today: Date,
): ResolvedRate {
  if (program === "cash")
    return { ratePercent: null, asOf: null, source: null, match: "none", stale: false };
  const rates = settings.rates;
  const pick =
    rates.find((r) => r.program === program && r.termYears === termYears) ||
    rates.find((r) => r.program === program) ||
    rates.find((r) => r.termYears === termYears) ||
    rates[0];
  if (!pick)
    return { ratePercent: null, asOf: null, source: null, match: "none", stale: false };
  const match =
    pick.program === program && pick.termYears === termYears
      ? "exact"
      : pick.program === program
        ? "term"
        : "program";
  const asOf = parseIsoDate(pick.asOf);
  const stale = !asOf || daysBetween(asOf, today) > settings.rateFreshnessDays;
  return {
    ratePercent: pick.ratePercent,
    asOf: pick.asOf,
    source: pick.source,
    match,
    matchedProgram: pick.program,
    matchedTerm: pick.termYears,
    stale,
  };
}

export type OfferRejection =
  | "not_approved"
  | "expired"
  | "not_started"
  | "program"
  | "term"
  | "invalid";

export function evaluateOffer(
  offer: FinancingOffer,
  ctx: { program: LoanProgram; termYears: number; today: Date },
): { ok: true } | { ok: false; reason: OfferRejection } {
  if (!offer.approvedForDisplay) return { ok: false, reason: "not_approved" };
  if (!Number.isFinite(offer.noteRatePercent) || offer.noteRatePercent < 0)
    return { ok: false, reason: "invalid" };
  const exp = parseIsoDate(offer.expiresAt);
  if (!exp || daysBetween(ctx.today, exp) < 0) return { ok: false, reason: "expired" };
  const start = parseIsoDate(offer.startsAt);
  if (start && daysBetween(ctx.today, start) > 0) return { ok: false, reason: "not_started" };
  if (offer.program !== "any" && offer.program !== ctx.program)
    return { ok: false, reason: "program" };
  if (offer.termYears !== ctx.termYears) return { ok: false, reason: "term" };
  return { ok: true };
}

export interface BuydownRow {
  label: "year1" | "year2" | "year3" | "year2plus" | "year3plus" | "year4plus" | "all";
  ratePercent: number;
  payment: number;
  /** Seller/builder-funded difference vs. the note-rate payment. */
  monthlySubsidy: number;
}

/**
 * Temporary buydown schedule. The loan amortizes at the contractual note
 * rate; reduced years show the borrower's subsidized payment, which is the
 * payment at the bought-down rate over the full term.
 */
export function buydownSchedule(
  loanAmount: number,
  noteRatePercent: number,
  termYears: number,
  buydown: FinancingOffer["buydown"],
): BuydownRow[] {
  const note = amortizedPayment(loanAmount, noteRatePercent, termYears);
  const at = (r: number) => amortizedPayment(loanAmount, Math.max(0, r), termYears);
  if (buydown === "3-2-1") {
    const rows: BuydownRow[] = [3, 2, 1].map((off, i) => {
      const r = Math.max(0, noteRatePercent - off);
      const payment = at(r);
      return { label: (["year1", "year2", "year3"] as const)[i], ratePercent: r, payment, monthlySubsidy: note - payment };
    });
    return [...rows, { label: "year4plus", ratePercent: noteRatePercent, payment: note, monthlySubsidy: 0 }];
  }
  if (buydown === "2-1") {
    const y1 = at(noteRatePercent - 2);
    const y2 = at(noteRatePercent - 1);
    return [
      { label: "year1", ratePercent: Math.max(0, noteRatePercent - 2), payment: y1, monthlySubsidy: note - y1 },
      { label: "year2", ratePercent: Math.max(0, noteRatePercent - 1), payment: y2, monthlySubsidy: note - y2 },
      { label: "year3plus", ratePercent: noteRatePercent, payment: note, monthlySubsidy: 0 },
    ];
  }
  if (buydown === "1-0") {
    const y1 = at(noteRatePercent - 1);
    return [
      { label: "year1", ratePercent: Math.max(0, noteRatePercent - 1), payment: y1, monthlySubsidy: note - y1 },
      { label: "year2plus", ratePercent: noteRatePercent, payment: note, monthlySubsidy: 0 },
    ];
  }
  return [{ label: "all", ratePercent: noteRatePercent, payment: note, monthlySubsidy: 0 }];
}

/** Rates keep up to three decimals (6.125 stays 6.125) and at least two (6.30). */
export function formatRatePercent(n: number): string {
  if (!Number.isFinite(n)) return "0.00";
  const three = n.toFixed(3);
  return three.endsWith("0") ? three.slice(0, -1) : three;
}
