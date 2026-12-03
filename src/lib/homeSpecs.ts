/** Luxury horizontal specs row helpers (beds · baths · sqft). */

export interface HomeSpecInput {
  beds: string;
  baths: string;
  sqft: string;
  /** When present, prefer FULL / HALF bath labels over a single baths value. */
  fullBaths?: string;
  halfBaths?: string;
}

export interface HomeSpecLabels {
  beds: string;
  baths: string;
  fullBaths: string;
  halfBaths: string;
  sqft: string;
}

const DEFAULT_LABELS: HomeSpecLabels = {
  beds: "Beds",
  baths: "Baths",
  fullBaths: "Full Baths",
  halfBaths: "Half Baths",
  sqft: "Sq.Ft.",
};

/** Drop leading ≈ / ~ / approx markers from showcase ranges for the specs row. */
export function stripApprox(value: string): string {
  return String(value || "")
    .replace(/^(≈|~=|∼|~|approx\.?\s*|approximately\s*)+/i, "")
    .trim();
}

/** Strip unit words so we can re-append a consistent SQ.FT. label. */
export function cleanSqftValue(sqft: string): string {
  return stripApprox(String(sqft || ""))
    .replace(/\s*(sq\.?\s*ft\.?|sqft|square\s*feet?)\s*$/i, "")
    .trim();
}

/** Strip bath unit words from a free-text bath field. */
export function cleanBathValue(baths: string): string {
  return stripApprox(String(baths || ""))
    .replace(/\s*(full\s+)?baths?\s*$/i, "")
    .replace(/\s*ba\.?\s*$/i, "")
    .trim();
}

function hasUseful(value: string | undefined | null): value is string {
  return Boolean(value && value.trim() && !/^n\/?a$/i.test(value.trim()));
}

/**
 * Build ordered uppercase-ready segments for the luxury specs row.
 * Uses FULL / HALF when half-bath data exists; otherwise a clean single baths part.
 */
export function buildHomeSpecParts(
  input: HomeSpecInput,
  labels: Partial<HomeSpecLabels> = {},
): string[] {
  const L = { ...DEFAULT_LABELS, ...labels };
  const parts: string[] = [];

  if (hasUseful(input.beds)) {
    parts.push(`${stripApprox(input.beds)} ${L.beds}`);
  }

  const half = hasUseful(input.halfBaths) ? stripApprox(input.halfBaths) : "";
  const fullRaw = hasUseful(input.fullBaths) ? input.fullBaths.trim() : "";
  if (half) {
    const fullValue = cleanBathValue(fullRaw || input.baths);
    if (hasUseful(fullValue)) {
      parts.push(`${fullValue} ${L.fullBaths}`);
    }
    parts.push(`${cleanBathValue(half) || half} ${L.halfBaths}`);
  } else if (hasUseful(input.baths)) {
    parts.push(`${cleanBathValue(input.baths)} ${L.baths}`);
  } else if (hasUseful(fullRaw)) {
    parts.push(`${cleanBathValue(fullRaw)} ${L.fullBaths}`);
  }

  if (hasUseful(input.sqft)) {
    const sq = cleanSqftValue(input.sqft);
    if (sq) parts.push(`${sq} ${L.sqft}`);
  }

  return parts;
}

export function joinHomeSpecParts(parts: string[], separator = " · "): string {
  return parts.filter(Boolean).join(separator);
}
