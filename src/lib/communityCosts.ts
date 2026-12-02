/**
 * Per-community / per-city payment defaults for cards + MortgageCalculator.
 * Snapshot copy (`hoa` string) stays human-readable; these numbers pre-fill
 * the adjustable tax % and HOA inputs. Estimates only — not a tax bill.
 */

import {
  DEFAULT_TAX_RATE_PERCENT,
  NEW_HOME_HOA_ESTIMATE,
} from "@/lib/mortgage";
import type { NewHome } from "@/data/newHomes";
import { resolveNewHomeSlug } from "@/data/newHomes";

export interface PaymentCostDefaults {
  /** Annual property-tax rate as a percent (e.g. 1.1). */
  taxRatePercent: number;
  /** Monthly HOA estimate layered into payment totals. */
  hoaMonthly: number;
  /** FHA-style MIP on townhome showcase math. */
  includeMip?: boolean;
}

/**
 * Purchase-oriented tax defaults by city/community area.
 * Closer to reassessed buyer bills (~1% Prop 13 + local) than ACS
 * “effective” rates, which mix long-held Prop 13 assessments.
 */
export const CITY_TAX_RATE_PERCENT: Record<string, number> = {
  fontana: 1.1,
  "north fontana": 1.1,
  ontario: 1.1,
  "jurupa valley": 1.1,
  corona: 1.12,
  "south corona": 1.12,
  "temescal valley": 1.15,
  "san bernardino": 1.1,
  verdemont: 1.1,
  eastvale: 1.1,
  "rancho cucamonga": 1.08,
  chino: 1.1,
  "chino hills": 1.1,
  upland: 1.08,
  riverside: 1.1,
  "long beach": 1.1,
  "los angeles": 1.12,
  irvine: 1.05,
  anaheim: 1.1,
  "high desert": 1.1,
  "inland empire": 1.1,
  "southeast la county": 1.12,
  "la county pocket": 1.12,
};

/**
 * Showcase community payment defaults (slug → numbers).
 * HOA midpoints track public snapshot ranges; tax follows city area.
 * Verdemont slug is included so PR #37 / CMS rows pick up defaults without
 * needing this PR to stack on that branch.
 */
export const COMMUNITY_PAYMENT_DEFAULTS: Record<string, PaymentCostDefaults> = {
  "gated-north-fontana-townhomes": {
    taxRatePercent: CITY_TAX_RATE_PERCENT.fontana,
    hoaMonthly: 340,
    includeMip: true,
  },
  "ontario-area-townhomes": {
    taxRatePercent: CITY_TAX_RATE_PERCENT.ontario,
    hoaMonthly: 275,
    includeMip: true,
  },
  "jurupa-valley-townhomes": {
    taxRatePercent: CITY_TAX_RATE_PERCENT["jurupa valley"],
    hoaMonthly: 375,
    includeMip: true,
  },
  "south-corona-homes": {
    taxRatePercent: CITY_TAX_RATE_PERCENT["temescal valley"],
    hoaMonthly: 290,
    includeMip: false,
  },
  "jurupa-valley-new-homes": {
    taxRatePercent: CITY_TAX_RATE_PERCENT["jurupa valley"],
    hoaMonthly: 300,
    includeMip: false,
  },
  "verdemont-estates": {
    taxRatePercent: CITY_TAX_RATE_PERCENT["san bernardino"],
    hoaMonthly: 0,
    includeMip: false,
  },
};

function normalizePlaceKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/,/g, " ")
    .replace(/\b(ca|california)\b/g, " ")
    .replace(/\b\d{5}(-\d{4})?\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** Resolve annual tax % for a city name, slug, or "City, CA 92407" line. */
export function getCityTaxRatePercent(
  cityOrSlug: string | null | undefined,
): number {
  if (!cityOrSlug) return DEFAULT_TAX_RATE_PERCENT;
  const key = normalizePlaceKey(cityOrSlug);
  if (!key) return DEFAULT_TAX_RATE_PERCENT;

  const direct = CITY_TAX_RATE_PERCENT[key];
  if (typeof direct === "number") return direct;

  // Slug form (temescal-valley) → spaced key
  const spaced = key.replace(/-/g, " ");
  if (CITY_TAX_RATE_PERCENT[spaced] != null) {
    return CITY_TAX_RATE_PERCENT[spaced];
  }

  // Match longest known city key contained in the place string
  let best: { len: number; rate: number } | null = null;
  for (const [place, rate] of Object.entries(CITY_TAX_RATE_PERCENT)) {
    if (key === place || key.startsWith(`${place} `) || key.includes(` ${place} `)) {
      if (!best || place.length > best.len) best = { len: place.length, rate };
    }
  }
  return best?.rate ?? DEFAULT_TAX_RATE_PERCENT;
}

/** Payment defaults for a showcase community slug (aliases resolved). */
export function getCommunityPaymentDefaults(
  slug: string | null | undefined,
): PaymentCostDefaults {
  if (!slug) {
    return {
      taxRatePercent: DEFAULT_TAX_RATE_PERCENT,
      hoaMonthly: 0,
      includeMip: false,
    };
  }
  const resolved = resolveNewHomeSlug(slug);
  const found =
    COMMUNITY_PAYMENT_DEFAULTS[resolved] ||
    COMMUNITY_PAYMENT_DEFAULTS[slug];
  if (found) return { ...found };

  return {
    taxRatePercent: DEFAULT_TAX_RATE_PERCENT,
    hoaMonthly: 0,
    includeMip: false,
  };
}

/**
 * Defaults for a NewHome row — prefers slug table, then area city tax,
 * then townhome HOA ballpark when style mentions townhome.
 */
export function paymentDefaultsForNewHome(home: Pick<NewHome, "slug" | "area" | "style">): PaymentCostDefaults {
  const bySlug = getCommunityPaymentDefaults(home.slug);
  if (COMMUNITY_PAYMENT_DEFAULTS[resolveNewHomeSlug(home.slug)] ||
      COMMUNITY_PAYMENT_DEFAULTS[home.slug]) {
    return bySlug;
  }

  const taxRatePercent = getCityTaxRatePercent(home.area);
  const style = (home.style || "").toLowerCase();
  const looksTownhome = /\btownhome/.test(style);
  return {
    taxRatePercent,
    hoaMonthly: looksTownhome ? NEW_HOME_HOA_ESTIMATE : 0,
    includeMip: looksTownhome,
  };
}
