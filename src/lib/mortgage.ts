/** Money/number formatting helpers. Payment math lives in `src/lib/finance/`. */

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
