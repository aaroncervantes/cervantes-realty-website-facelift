import type {
  AssessmentInfo,
  Coverage,
  DuesInfo,
  Fact,
  FactStatus,
  FinancingOffer,
  Frequency,
  InsuranceInfo,
  PlanFinancials,
  PropertyFinancials,
  TaxInfo,
} from "./types";

/**
 * Defensive parser for `financials` JSON coming from the database or a
 * shared link. Unknown keys are dropped and malformed values become
 * "unknown" — never a fabricated number.
 */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, 500) : undefined;
const date = (v: unknown): string | undefined =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const STATUSES: FactStatus[] = ["verified", "estimated", "unknown", "included_elsewhere"];
const status = (v: unknown): FactStatus =>
  STATUSES.includes(v as FactStatus) ? (v as FactStatus) : "unknown";
const COVERAGE: Coverage[] = ["unknown", "none", "listed"];
const coverage = (v: unknown): Coverage =>
  COVERAGE.includes(v as Coverage) ? (v as Coverage) : "unknown";
const FREQ: Frequency[] = ["monthly", "quarterly", "semiannual", "annual"];
const freq = (v: unknown): Frequency =>
  FREQ.includes(v as Frequency) ? (v as Frequency) : "monthly";
const id = (v: unknown, i: number) => str(v)?.slice(0, 60) || `item-${i + 1}`;

function fact(v: unknown): Fact | undefined {
  if (!isObj(v)) return undefined;
  const value = num(v.value);
  return {
    value,
    status: value === null ? "unknown" : status(v.status),
    source: str(v.source),
    checkedAt: date(v.checkedAt),
    expiresAt: date(v.expiresAt),
    note: str(v.note),
  };
}

function dues(v: unknown): DuesInfo | undefined {
  if (!isObj(v)) return undefined;
  const items = Array.isArray(v.items) ? v.items.filter(isObj) : [];
  return {
    coverage: coverage(v.coverage),
    source: str(v.source),
    checkedAt: date(v.checkedAt),
    items: items.map((d, i) => ({
      id: id(d.id, i),
      label: str(d.label) || "HOA",
      kind: (["hoa", "master", "sub", "other"].includes(d.kind as string)
        ? d.kind
        : "hoa") as DuesInfo["items"][number]["kind"],
      amount: num(d.amount),
      amountHigh: num(d.amountHigh),
      frequency: freq(d.frequency),
      status: status(d.status),
      source: str(d.source),
      checkedAt: date(d.checkedAt),
      expiresAt: date(d.expiresAt),
      includesMasterInsurance: Boolean(d.includesMasterInsurance),
    })),
  };
}

function assessments(v: unknown): AssessmentInfo | undefined {
  if (!isObj(v)) return undefined;
  const items = Array.isArray(v.items) ? v.items.filter(isObj) : [];
  return {
    coverage: coverage(v.coverage),
    source: str(v.source),
    checkedAt: date(v.checkedAt),
    items: items.map((a, i) => ({
      id: id(a.id, i),
      label: str(a.label) || "Special tax",
      kind: (["mello_roos", "cfd", "special", "other"].includes(a.kind as string)
        ? a.kind
        : "cfd") as AssessmentInfo["items"][number]["kind"],
      annualAmount: num(a.annualAmount),
      status: status(a.status),
      source: str(a.source),
      checkedAt: date(a.checkedAt),
      expiresAt: date(a.expiresAt),
    })),
  };
}

function tax(v: unknown): TaxInfo | undefined {
  if (!isObj(v)) return undefined;
  return {
    mode: v.mode === "combined" ? "combined" : v.mode === "itemized" ? "itemized" : undefined,
    adValoremRatePercent: fact(v.adValoremRatePercent),
    taxableValue: fact(v.taxableValue),
    combinedRatePercent: fact(v.combinedRatePercent),
    combinedAnnualAmount: fact(v.combinedAnnualAmount),
    combinedIncludes: Array.isArray(v.combinedIncludes)
      ? v.combinedIncludes.filter((x): x is string => typeof x === "string").slice(0, 20)
      : undefined,
    combinedCoverageConfirmed: Boolean(v.combinedCoverageConfirmed),
  };
}

function insurance(v: unknown): InsuranceInfo | undefined {
  if (!isObj(v)) return undefined;
  return {
    policyType: (["ho3", "ho6", "unknown"].includes(v.policyType as string)
      ? v.policyType
      : undefined) as InsuranceInfo["policyType"],
    annualAmount: fact(v.annualAmount),
    annualRatePercent: fact(v.annualRatePercent),
  };
}

function offers(v: unknown): FinancingOffer[] | undefined {
  if (!Array.isArray(v)) return undefined;
  return v.filter(isObj).map((o, i) => ({
    id: id(o.id, i),
    label: str(o.label) || "Builder financing",
    program: (["conventional", "fha", "va", "any"].includes(o.program as string)
      ? o.program
      : "any") as FinancingOffer["program"],
    termYears: num(o.termYears) ?? 30,
    noteRatePercent: num(o.noteRatePercent) ?? NaN,
    buydown: (["none", "3-2-1", "2-1", "1-0"].includes(o.buydown as string)
      ? o.buydown
      : "none") as FinancingOffer["buydown"],
    points: num(o.points),
    lender: str(o.lender),
    startsAt: date(o.startsAt),
    expiresAt: date(o.expiresAt) || "",
    conditions: str(o.conditions),
    disclosure: str(o.disclosure),
    approvedForDisplay: o.approvedForDisplay === true,
    source: str(o.source),
    checkedAt: date(o.checkedAt),
  }));
}

function collections(v: unknown): PropertyFinancials["collections"] {
  if (!Array.isArray(v)) return undefined;
  return v.filter(isObj).map((c, i) => ({
    id: id(c.id, i),
    name: str(c.name) || `Collection ${i + 1}`,
    hoa: dues(c.hoa),
    assessments: assessments(c.assessments),
    tax: tax(c.tax),
    insurance: insurance(c.insurance),
    offers: offers(c.offers),
  }));
}

function otherCosts(v: unknown): PropertyFinancials["otherCosts"] {
  if (!Array.isArray(v)) return undefined;
  return v.filter(isObj).map((o, i) => ({
    id: id(o.id, i),
    label: str(o.label) || "Other cost",
    monthly: num(o.monthly),
    status: status(o.status),
    source: str(o.source),
    checkedAt: date(o.checkedAt),
  }));
}

function plans(v: unknown): PlanFinancials[] | undefined {
  if (!Array.isArray(v)) return undefined;
  return v.filter(isObj).map((p, i) => ({
    id: id(p.id, i),
    name: str(p.name) || `Plan ${i + 1}`,
    kind: p.kind === "homesite" ? "homesite" : "plan",
    collectionId: str(p.collectionId)?.slice(0, 60),
    price: fact(p.price) ?? { value: null, status: "unknown" },
    lotPremium: num(p.lotPremium),
    options: num(p.options),
    available: p.available !== false,
    hoa: dues(p.hoa),
    assessments: assessments(p.assessments),
    tax: tax(p.tax),
    insurance: insurance(p.insurance),
    offers: offers(p.offers),
  }));
}

export function normalizeFinancials(raw: unknown): PropertyFinancials {
  if (!isObj(raw)) return { version: 1 };
  const d = isObj(raw.defaults) ? raw.defaults : undefined;
  const r = isObj(raw.review) ? raw.review : undefined;
  const out: PropertyFinancials = {
    version: 1,
    price: fact(raw.price),
    priceHigh: fact(raw.priceHigh),
    propertyType: (["single_family", "townhome", "condo", "manufactured", "other"].includes(
      raw.propertyType as string,
    )
      ? raw.propertyType
      : undefined) as PropertyFinancials["propertyType"],
    county: (["riverside", "san_bernardino", "los_angeles", "orange"].includes(raw.county as string)
      ? raw.county
      : undefined) as PropertyFinancials["county"],
    hoa: dues(raw.hoa),
    hoaAppliesToAllPlans: raw.hoaAppliesToAllPlans === false ? false : undefined,
    assessments: assessments(raw.assessments),
    assessmentsApplyToAllPlans: raw.assessmentsApplyToAllPlans === false ? false : undefined,
    tax: tax(raw.tax),
    insurance: insurance(raw.insurance),
    defaults: d
      ? {
          program: (["conventional", "fha", "va", "cash"].includes(d.program as string)
            ? d.program
            : undefined) as NonNullable<PropertyFinancials["defaults"]>["program"],
          downPercent: num(d.downPercent) ?? undefined,
          termYears: num(d.termYears) ?? undefined,
        }
      : undefined,
    offers: offers(raw.offers),
    collections: collections(raw.collections),
    plans: plans(raw.plans),
    pmiRatePercent: fact(raw.pmiRatePercent),
    otherCosts: otherCosts(raw.otherCosts),
    review: r
      ? {
          status: (["needs_review", "in_progress", "reviewed"].includes(r.status as string)
            ? r.status
            : "needs_review") as NonNullable<PropertyFinancials["review"]>["status"],
          notes: str(r.notes),
          reviewedAt: date(r.reviewedAt),
        }
      : undefined,
  };
  return JSON.parse(JSON.stringify(out)) as PropertyFinancials;
}
