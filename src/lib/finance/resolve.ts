import {
  calculatePayment,
  type DuesInput,
  type LineGroup,
  type PaymentInput,
  type PaymentResult,
  type TaxInput,
} from "./engine";
import { limitsFor, type FinanceSettings } from "./settings";
import {
  buydownSchedule,
  daysBetween,
  evaluateOffer,
  parseIsoDate,
  resolvePlanningRate,
  type BuydownRow,
  type ResolvedRate,
} from "./rates";
import type {
  AssessmentInfo,
  County,
  DuesInfo,
  Fact,
  FactStatus,
  FinancingOffer,
  InsuranceInfo,
  LineStatus,
  LoanProgram,
  PlanFinancials,
  PropertyFinancials,
  PropertyType,
  TaxInfo,
} from "./types";

/** A priced thing the estimator can describe: a listing, a showcase, or a generic example. */
export interface FinanceSubject {
  /** Stable public reference: listing:<id> | showcase:<slug> | example */
  ref: string;
  kind: "listing" | "showcase" | "example";
  title: string;
  location?: string;
  price: number | null;
  /** list = this listing's price; example = showcase headline price; generic = calculator example. */
  priceKind: "list" | "example" | "generic";
  priceHigh?: number | null;
  financials: PropertyFinancials;
  county?: County;
  propertyType?: PropertyType;
}

export interface BuyerEdits {
  price?: number;
  hoaMonthly?: number;
  taxRatePercent?: number;
  assessmentsAnnual?: number;
  insuranceAnnual?: number;
  pmiPercent?: number;
}

export interface Scenario {
  program: LoanProgram;
  downMode: "percent" | "amount";
  downValue: number;
  termYears: number;
  rateOverride: number | null;
  vaFirstUse: boolean;
  vaExempt: boolean;
  financeFee: boolean;
  planId: string | null;
  offerId: string | null;
  edits: BuyerEdits;
  exclude: LineGroup[];
}

export const TERM_OPTIONS = [30, 20, 15, 10] as const;
export const PROGRAMS: LoanProgram[] = ["conventional", "fha", "va", "cash"];

export function defaultScenario(subject: FinanceSubject | null): Scenario {
  const d = subject?.financials.defaults;
  return {
    program: d?.program ?? "conventional",
    downMode: "percent",
    downValue: d?.downPercent ?? 20,
    termYears: d?.termYears ?? 30,
    rateOverride: null,
    vaFirstUse: true,
    vaExempt: false,
    financeFee: true,
    planId: null,
    offerId: null,
    edits: {},
    exclude: [],
  };
}

export interface LineMeta {
  status: LineStatus;
  source?: string;
  checkedAt?: string;
  /** How the amount was derived, for the breakdown. */
  basis?:
    | { kind: "rate_of_price"; ratePercent: number; base: number; proxy: boolean }
    | { kind: "fixed_annual"; annual: number }
    | { kind: "fixed_monthly"; monthly: number }
    | { kind: "program"; ratePercent: number; base: number }
    | { kind: "pmi_quote_needed" }
    | { kind: "ho6_needed" }
    | { kind: "combined"; includes: string[] };
}

export interface EffectiveRecord {
  price: number | null;
  priceKind: FinanceSubject["priceKind"] | "plan";
  priceStatus: FactStatus;
  priceSource?: string;
  priceCheckedAt?: string;
  plan: PlanFinancials | null;
  hoa: DuesInfo | undefined;
  assessments: AssessmentInfo | undefined;
  tax: TaxInfo | undefined;
  insurance: InsuranceInfo | undefined;
  offers: FinancingOffer[];
}

function usable(f: Fact | undefined, _today: Date): f is Fact & { value: number } {
  return (
    !!f &&
    f.status !== "unknown" &&
    f.status !== "included_elsewhere" &&
    typeof f.value === "number" &&
    Number.isFinite(f.value)
  );
}

export function isExpired(expiresAt: string | undefined, today: Date): boolean {
  const d = parseIsoDate(expiresAt);
  return !!d && daysBetween(today, d) < 0;
}

/** Verified facts past their expiry are shown as estimates until re-checked. */
function displayStatus(status: FactStatus, expiresAt: string | undefined, today: Date): FactStatus {
  if (status === "verified" && isExpired(expiresAt, today)) return "estimated";
  return status;
}

export function effectiveRecord(
  subject: FinanceSubject,
  planId: string | null,
): EffectiveRecord {
  const f = subject.financials;
  const plan = planId ? f.plans?.find((p) => p.id === planId) ?? null : null;
  if (plan) {
    const base = typeof plan.price.value === "number" ? plan.price.value : null;
    const extras = (plan.lotPremium ?? 0) + (plan.options ?? 0);
    return {
      price: base === null ? null : base + extras,
      priceKind: "plan",
      priceStatus: plan.price.status,
      priceSource: plan.price.source,
      priceCheckedAt: plan.price.checkedAt,
      plan,
      hoa: plan.hoa ?? (f.hoaAppliesToAllPlans === false ? undefined : f.hoa),
      assessments:
        plan.assessments ??
        (f.assessmentsApplyToAllPlans === false ? undefined : f.assessments),
      tax: plan.tax ?? f.tax,
      insurance: plan.insurance ?? f.insurance,
      offers: plan.offers ?? f.offers ?? [],
    };
  }
  const priceFact = f.price;
  const priceFromFact =
    priceFact && priceFact.status !== "unknown" && typeof priceFact.value === "number"
      ? priceFact.value
      : null;
  return {
    price: priceFromFact ?? subject.price,
    priceKind: subject.priceKind,
    priceStatus: priceFact?.status ?? (subject.kind === "listing" ? "verified" : "estimated"),
    priceSource: priceFact?.source,
    priceCheckedAt: priceFact?.checkedAt,
    plan: null,
    hoa: f.hoa,
    assessments: f.assessments,
    tax: f.tax,
    insurance: f.insurance,
    offers: f.offers ?? [],
  };
}

export interface ApplicableOffer {
  offer: FinancingOffer;
  schedule: BuydownRow[];
}

export interface ResolvedPayment {
  input: PaymentInput;
  result: PaymentResult;
  /** Same scenario at the planning/own rate when a builder offer is applied. */
  standard: PaymentResult | null;
  meta: Record<string, LineMeta>;
  rate: ResolvedRate & { used: number; overridden: boolean; offerApplied: boolean };
  record: EffectiveRecord;
  price: number;
  offers: ApplicableOffer[];
  activeOffer: ApplicableOffer | null;
}

function assessmentsFor(
  info: AssessmentInfo | undefined,
  today: Date,
  meta: Record<string, LineMeta>,
): PaymentInput["tax"]["assessments"] {
  if (!info) return { coverage: "unknown", items: [] };
  for (const i of info.items) {
    meta[`assess:${i.id}`] = {
      status: displayStatus(i.status, i.expiresAt, today),
      source: i.source,
      checkedAt: i.checkedAt,
      basis: typeof i.annualAmount === "number" ? { kind: "fixed_annual", annual: i.annualAmount } : undefined,
    };
  }
  return {
    coverage: info.coverage,
    items: info.items.map((i) => ({
      id: i.id,
      label: i.label,
      annualAmount:
        i.status === "included_elsewhere"
          ? 0
          : i.status === "unknown"
            ? null
            : i.annualAmount,
    })),
  };
}

export function resolvePayment(
  subject: FinanceSubject,
  scenario: Scenario,
  settings: FinanceSettings,
  today: Date,
): ResolvedPayment {
  const record = effectiveRecord(subject, scenario.planId);
  const edits = scenario.edits;
  const meta: Record<string, LineMeta> = {};
  const price =
    typeof edits.price === "number" && edits.price > 0 ? edits.price : record.price ?? 0;
  const downPayment =
    scenario.downMode === "amount"
      ? scenario.downValue
      : (price * scenario.downValue) / 100;

  // Tax + assessments
  let tax: TaxInput;
  const assessments: PaymentInput["tax"]["assessments"] =
    typeof edits.assessmentsAnnual === "number"
      ? {
          coverage: edits.assessmentsAnnual > 0 ? "listed" : "none",
          items:
            edits.assessmentsAnnual > 0
              ? [{ id: "buyer", label: "", annualAmount: edits.assessmentsAnnual }]
              : [],
        }
      : assessmentsFor(record.assessments, today, meta);
  if (typeof edits.assessmentsAnnual === "number") {
    meta["assess:buyer"] = {
      status: "buyer_edited",
      basis: { kind: "fixed_annual", annual: edits.assessmentsAnnual },
    };
  }
  const t = record.tax;
  if (t?.mode === "combined" && typeof edits.taxRatePercent !== "number") {
    const amt = usable(t.combinedAnnualAmount, today) ? t.combinedAnnualAmount : undefined;
    const rate = usable(t.combinedRatePercent, today) ? t.combinedRatePercent : undefined;
    const fact = amt ?? rate;
    tax = {
      mode: "combined",
      combinedAnnualAmount: amt?.value ?? null,
      combinedRatePercent: amt ? null : rate?.value ?? null,
      includedAssessmentIds: t.combinedIncludes ?? [],
      coverageConfirmed: Boolean(t.combinedCoverageConfirmed),
      assessments,
    };
    meta.tax = {
      status: fact ? displayStatus(fact.status, fact.expiresAt, today) : "unknown",
      source: fact?.source,
      checkedAt: fact?.checkedAt,
      basis: { kind: "combined", includes: t.combinedIncludes ?? [] },
    };
  } else {
    const recRate = usable(t?.adValoremRatePercent, today) ? t!.adValoremRatePercent! : undefined;
    const taxable = usable(t?.taxableValue, today) ? t!.taxableValue! : undefined;
    let ratePercent: number;
    if (typeof edits.taxRatePercent === "number") {
      ratePercent = edits.taxRatePercent;
      meta.tax = { status: "buyer_edited" };
    } else if (recRate) {
      ratePercent = recRate.value as number;
      meta.tax = {
        status: displayStatus(recRate.status, recRate.expiresAt, today),
        source: recRate.source,
        checkedAt: recRate.checkedAt,
      };
    } else {
      ratePercent = settings.taxBenchmark.ratePercent;
      meta.tax = {
        status: "benchmark",
        source: settings.taxBenchmark.source,
        checkedAt: settings.taxBenchmark.checkedAt,
      };
    }
    const base = taxable ? (taxable.value as number) : price;
    meta.tax.basis = { kind: "rate_of_price", ratePercent, base, proxy: !taxable };
    tax = {
      mode: "itemized",
      adValoremRatePercent: ratePercent,
      taxableValue: taxable ? (taxable.value as number) : null,
      assessments,
    };
  }

  // Insurance
  const ins = record.insurance;
  let insurance: PaymentInput["insurance"];
  const attached =
    ins?.policyType === "ho6" ||
    subject.propertyType === "townhome" ||
    subject.propertyType === "condo";
  if (typeof edits.insuranceAnnual === "number") {
    insurance = { annualAmount: edits.insuranceAnnual };
    meta.ins = { status: "buyer_edited", basis: { kind: "fixed_annual", annual: edits.insuranceAnnual } };
  } else if (ins?.annualAmount && ins.annualAmount.status === "included_elsewhere") {
    insurance = { annualAmount: 0 };
    meta.ins = { status: "included_elsewhere", source: ins.annualAmount.source };
  } else if (usable(ins?.annualAmount, today)) {
    const f = ins!.annualAmount!;
    insurance = { annualAmount: f.value as number };
    meta.ins = {
      status: displayStatus(f.status, f.expiresAt, today),
      source: f.source,
      checkedAt: f.checkedAt,
      basis: { kind: "fixed_annual", annual: f.value as number },
    };
  } else if (usable(ins?.annualRatePercent, today)) {
    const f = ins!.annualRatePercent!;
    insurance = { annualRatePercent: f.value as number };
    meta.ins = {
      status: displayStatus(f.status, f.expiresAt, today),
      source: f.source,
      checkedAt: f.checkedAt,
      basis: { kind: "rate_of_price", ratePercent: f.value as number, base: price, proxy: false },
    };
  } else if (attached) {
    insurance = {};
    meta.ins = { status: "unknown", basis: { kind: "ho6_needed" } };
  } else {
    insurance = { annualRatePercent: settings.insuranceBenchmark.ratePercent };
    meta.ins = {
      status: "benchmark",
      source: settings.insuranceBenchmark.source,
      checkedAt: settings.insuranceBenchmark.checkedAt,
      basis: {
        kind: "rate_of_price",
        ratePercent: settings.insuranceBenchmark.ratePercent,
        base: price,
        proxy: false,
      },
    };
  }

  // HOA / association dues
  let dues: DuesInput;
  if (typeof edits.hoaMonthly === "number") {
    dues =
      edits.hoaMonthly > 0
        ? { coverage: "listed", items: [{ id: "buyer", label: "", amount: edits.hoaMonthly, frequency: "monthly" }] }
        : { coverage: "none", items: [] };
    meta["hoa:buyer"] = { status: "buyer_edited", basis: { kind: "fixed_monthly", monthly: edits.hoaMonthly } };
  } else if (record.hoa) {
    dues = {
      coverage: record.hoa.coverage,
      items: record.hoa.items.map((d) => ({
        id: d.id,
        label: d.label,
        amount: d.status === "included_elsewhere" ? 0 : d.status === "unknown" ? null : d.amount,
        amountHigh: d.status === "unknown" ? null : d.amountHigh ?? null,
        frequency: d.frequency,
      })),
    };
    for (const d of record.hoa.items) {
      meta[`hoa:${d.id}`] = {
        status: displayStatus(d.status, d.expiresAt, today),
        source: d.source,
        checkedAt: d.checkedAt,
      };
    }
  } else {
    dues = { coverage: "unknown", items: [] };
  }

  // Rate
  const planning = resolvePlanningRate(settings, scenario.program, scenario.termYears, today);
  const offers: ApplicableOffer[] = [];
  const baseLoanForSchedule = Math.max(0, price - downPayment);
  for (const offer of record.offers) {
    const ev = evaluateOffer(offer, {
      program: scenario.program,
      termYears: scenario.termYears,
      today,
    });
    if (ev.ok) {
      offers.push({
        offer,
        schedule: buydownSchedule(baseLoanForSchedule, offer.noteRatePercent, scenario.termYears, offer.buydown),
      });
    }
  }
  const activeOffer = offers.find((o) => o.offer.id === scenario.offerId) ?? null;
  const ownRate =
    typeof scenario.rateOverride === "number" ? scenario.rateOverride : planning.ratePercent ?? 0;
  const used = activeOffer ? activeOffer.offer.noteRatePercent : ownRate;

  const pmiPercent =
    typeof edits.pmiPercent === "number" ? edits.pmiPercent : settings.conventional.pmiAnnualPercent;

  const input: PaymentInput = {
    price,
    downPayment,
    program: scenario.program,
    termYears: scenario.termYears,
    noteRatePercent: used,
    financeUpfrontFee: scenario.financeFee,
    vaFirstUse: scenario.vaFirstUse,
    vaExempt: scenario.vaExempt,
    pmiAnnualPercent: pmiPercent,
    tax,
    insurance,
    dues,
    exclude: scenario.exclude,
    rules: settings,
    limits: limitsFor(settings, subject.county ?? subject.financials.county, today),
  };
  const result = calculatePayment(input);
  const standard = activeOffer ? calculatePayment({ ...input, noteRatePercent: ownRate }) : null;

  if (result.lines.some((l) => l.key === "mi")) {
    meta.mi =
      scenario.program === "fha"
        ? {
            status: "computed",
            source: settings.fha.source,
            basis: { kind: "program", ratePercent: result.miAnnualPercent ?? 0, base: result.baseLoan },
          }
        : typeof edits.pmiPercent === "number"
          ? {
              status: "buyer_edited",
              basis: { kind: "program", ratePercent: edits.pmiPercent, base: result.baseLoan },
            }
          : result.miAnnualPercent === null
            ? { status: "unknown", source: settings.conventional.pmiSource, basis: { kind: "pmi_quote_needed" } }
            : {
                status: "estimated",
                source: settings.conventional.pmiSource,
                basis: { kind: "program", ratePercent: result.miAnnualPercent, base: result.baseLoan },
              };
  }

  return {
    input,
    result,
    standard,
    meta,
    rate: {
      ...planning,
      used,
      overridden: typeof scenario.rateOverride === "number",
      offerApplied: !!activeOffer,
    },
    record,
    price,
    offers,
    activeOffer,
  };
}

const CITY_COUNTY: [RegExp, County][] = [
  [/\b(phelan|fontana|ontario|rancho cucamonga|san bernardino|verdemont|redlands|rialto|upland|chino|hesperia|victorville|apple valley|yucaipa|highland|colton|montclair|adelanto|loma linda)\b/i, "san_bernardino"],
  [/\b(jurupa valley|eastvale|corona|temescal valley|riverside|norco|moreno valley|menifee|murrieta|temecula|perris|lake elsinore|hemet|beaumont|banning|palm springs|indio)\b/i, "riverside"],
  [/\b(long beach|los angeles|pasadena|torrance|whittier|downey|lakewood|pomona|glendale|burbank|santa clarita|lancaster|palmdale|compton|carson|norwalk|cerritos)\b/i, "los_angeles"],
  [/\b(irvine|anaheim|santa ana|huntington beach|costa mesa|orange|fullerton|garden grove|tustin|mission viejo|newport beach|yorba linda|brea)\b/i, "orange"],
];

/** County for loan-limit lookups only — never used to infer HOA, CFD or tax. */
export function inferCounty(text: string | undefined | null): County | undefined {
  if (!text) return undefined;
  for (const [re, county] of CITY_COUNTY) if (re.test(text)) return county;
  return undefined;
}

export function inferPropertyType(text: string | undefined | null): PropertyType | undefined {
  if (!text) return undefined;
  if (/town\s*home|townhouse/i.test(text)) return "townhome";
  if (/condo/i.test(text)) return "condo";
  if (/manufactured|mobile/i.test(text)) return "manufactured";
  if (/single[-\s]*family|detached|estate|sfr/i.test(text)) return "single_family";
  return undefined;
}
