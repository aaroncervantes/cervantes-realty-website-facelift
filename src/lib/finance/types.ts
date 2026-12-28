/**
 * Property-level financial assumptions. Stored as JSON in
 * `listings.financials` / `showcase_homes.financials` and edited in Admin.
 * Every money field carries its own verification state so the public UI can
 * label it honestly and Admin can list what still needs confirming.
 */

export type FactStatus =
  | "verified"
  | "estimated"
  | "unknown"
  | "included_elsewhere";

/** Runtime-only states layered on top of stored facts. */
export type LineStatus = FactStatus | "buyer_edited" | "benchmark" | "computed";

export interface Fact {
  value: number | null;
  status: FactStatus;
  source?: string;
  /** YYYY-MM-DD the value was last checked against a record. */
  checkedAt?: string;
  /** YYYY-MM-DD after which the value should be re-checked. */
  expiresAt?: string;
  note?: string;
}

export type Frequency = "monthly" | "quarterly" | "semiannual" | "annual";

/** unknown = not yet confirmed (never treated as $0); none = confirmed zero. */
export type Coverage = "unknown" | "none" | "listed";

export interface DuesItem {
  id: string;
  label: string;
  kind: "hoa" | "master" | "sub" | "other";
  amount: number | null;
  /** Upper end when only a documented range is known. */
  amountHigh?: number | null;
  frequency: Frequency;
  status: FactStatus;
  source?: string;
  checkedAt?: string;
  expiresAt?: string;
  /** Association master policy covers the structure (HO-6 instead of HO-3). */
  includesMasterInsurance?: boolean;
}

export interface DuesInfo {
  coverage: Coverage;
  items: DuesItem[];
  source?: string;
  checkedAt?: string;
}

export interface AssessmentItem {
  id: string;
  label: string;
  kind: "mello_roos" | "cfd" | "special" | "other";
  annualAmount: number | null;
  status: FactStatus;
  source?: string;
  checkedAt?: string;
  expiresAt?: string;
}

export interface AssessmentInfo {
  coverage: Coverage;
  items: AssessmentItem[];
  source?: string;
  checkedAt?: string;
}

export type TaxMode = "itemized" | "combined";

export interface TaxInfo {
  /** Unset = itemized with the site planning benchmark. */
  mode?: TaxMode;
  /** Itemized: annual ad valorem rate as a percent (1.1 = 1.10%). */
  adValoremRatePercent?: Fact;
  /** Itemized: post-purchase taxable value. Defaults to purchase price (labeled proxy). */
  taxableValue?: Fact;
  /** Combined: documented inclusive annual rate as a percent. */
  combinedRatePercent?: Fact;
  /** Combined: documented inclusive annual dollar amount (fixed). */
  combinedAnnualAmount?: Fact;
  /** Combined: ids of assessment items already inside the combined figure. */
  combinedIncludes?: string[];
  /** Combined: true once the record states exactly which assessments it includes. */
  combinedCoverageConfirmed?: boolean;
}

export type PolicyType = "ho3" | "ho6" | "unknown";

export interface InsuranceInfo {
  policyType?: PolicyType;
  /** Dollar quote per year (preferred). */
  annualAmount?: Fact;
  /** Annual premium as a percent of price. */
  annualRatePercent?: Fact;
}

export type LoanProgram = "conventional" | "fha" | "va" | "cash";

export interface FinancingOffer {
  id: string;
  label: string;
  program: LoanProgram | "any";
  termYears: number;
  /** Contractual note rate used for amortization. */
  noteRatePercent: number;
  buydown: "none" | "3-2-1" | "2-1" | "1-0";
  points?: number | null;
  lender?: string;
  startsAt?: string;
  expiresAt: string;
  conditions?: string;
  disclosure?: string;
  approvedForDisplay: boolean;
  source?: string;
  checkedAt?: string;
}

export type PropertyType =
  | "single_family"
  | "townhome"
  | "condo"
  | "manufactured"
  | "other";

export type County =
  | "riverside"
  | "san_bernardino"
  | "los_angeles"
  | "orange";

/** A collection or phase inside a community; its values sit between plan and community. */
export interface CollectionFinancials {
  id: string;
  name: string;
  hoa?: DuesInfo;
  assessments?: AssessmentInfo;
  tax?: TaxInfo;
  insurance?: InsuranceInfo;
  offers?: FinancingOffer[];
}

/** A floor plan or a specific homesite inside a showcase community. */
export interface PlanFinancials {
  id: string;
  name: string;
  kind: "plan" | "homesite";
  /** Collection or phase this plan/homesite belongs to (see `collections`). */
  collectionId?: string;
  price: Fact;
  lotPremium?: number | null;
  options?: number | null;
  available?: boolean;
  hoa?: DuesInfo;
  assessments?: AssessmentInfo;
  tax?: TaxInfo;
  insurance?: InsuranceInfo;
  offers?: FinancingOffer[];
}

export type ReviewStatus = "needs_review" | "in_progress" | "reviewed";

export interface PropertyFinancials {
  version: 1;
  price?: Fact;
  priceHigh?: Fact;
  propertyType?: PropertyType;
  county?: County;
  hoa?: DuesInfo;
  /** false = community dues differ by plan; do not inherit into plans. */
  hoaAppliesToAllPlans?: boolean;
  assessments?: AssessmentInfo;
  assessmentsApplyToAllPlans?: boolean;
  tax?: TaxInfo;
  insurance?: InsuranceInfo;
  defaults?: {
    program?: LoanProgram;
    downPercent?: number;
    termYears?: number;
  };
  offers?: FinancingOffer[];
  collections?: CollectionFinancials[];
  plans?: PlanFinancials[];
  /** Conventional PMI annual % of loan for this property; overrides the site PMI table. */
  pmiRatePercent?: Fact;
  /** Other recurring charges paid directly (e.g. monthly HOA transfer fee), shown under "other". */
  otherCosts?: { id: string; label: string; monthly: number | null; status: FactStatus; source?: string; checkedAt?: string }[];
  review?: {
    status: ReviewStatus;
    notes?: string;
    reviewedAt?: string;
  };
}

export function emptyFinancials(): PropertyFinancials {
  return { version: 1 };
}
