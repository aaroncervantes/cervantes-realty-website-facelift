import { buildHomeSpecParts, type HomeSpecInput } from "@/lib/homeSpecs";
import { formatCurrency } from "@/lib/mortgage";
import { useLang } from "@/lib/i18n";

type Size = "detail" | "card";

export function HomeSpecsRow({
  beds,
  baths,
  sqft,
  fullBaths,
  halfBaths,
  estPayment,
  size = "detail",
  className = "",
}: HomeSpecInput & {
  /** Monthly estimate (already rounded if desired). Omit to hide payment. */
  estPayment?: number;
  size?: Size;
  className?: string;
}) {
  const { t } = useLang();
  const parts = buildHomeSpecParts(
    { beds, baths, sqft, fullBaths, halfBaths },
    {
      beds: t.specsBeds,
      baths: t.specsBaths,
      fullBaths: t.specsFullBaths,
      halfBaths: t.specsHalfBaths,
      sqft: t.specsSqft,
    },
  );

  if (parts.length === 0 && !(estPayment != null && estPayment > 0)) {
    return null;
  }

  const isDetail = size === "detail";
  const typeClass = isDetail
    ? "text-[13px] md:text-sm tracking-[0.14em]"
    : "text-[11px] tracking-[0.12em]";

  const payment =
    estPayment != null && estPayment > 0 ? (
      <p
        className={`whitespace-nowrap font-medium uppercase text-[#1a1a1a] tabular-nums ${typeClass} ${
          isDetail ? "ml-auto" : ""
        }`}
        style={{ fontFeatureSettings: '"tnum" 1, "lnum" 1' }}
      >
        <span className="text-[#8a857c]">{t.estPaymentLabel}</span>
        <span className="ml-2">{formatCurrency(estPayment)}</span>
      </p>
    ) : null;

  // Cards stack payment under specs (narrow). Detail keeps payment on the far right.
  if (!isDetail) {
    return (
      <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
        {parts.length > 0 && (
          <p
            className={`flex flex-wrap items-baseline gap-x-0 gap-y-1 font-medium uppercase text-[#3d3a35] tabular-nums ${typeClass}`}
            style={{ fontFeatureSettings: '"tnum" 1, "lnum" 1' }}
          >
            {parts.map((part, i) => (
              <span key={`${part}-${i}`} className="inline-flex items-baseline">
                <span className="whitespace-nowrap">{part}</span>
                {i < parts.length - 1 && (
                  <span className="mx-2 text-[#c9a84c]/70" aria-hidden>
                    ·
                  </span>
                )}
              </span>
            ))}
          </p>
        )}
        {payment}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-baseline gap-x-6 gap-y-2 min-w-0 ${className}`}
    >
      {parts.length > 0 && (
        <p
          className={`flex flex-wrap items-baseline min-w-0 font-medium uppercase text-[#3d3a35] tabular-nums ${typeClass}`}
          style={{ fontFeatureSettings: '"tnum" 1, "lnum" 1' }}
        >
          {parts.map((part, i) => (
            <span key={`${part}-${i}`} className="inline-flex items-baseline">
              <span className="whitespace-nowrap">{part}</span>
              {i < parts.length - 1 && (
                <span className="mx-2 text-[#c9a84c]/70" aria-hidden>
                  ·
                </span>
              )}
            </span>
          ))}
        </p>
      )}
      {payment}
    </div>
  );
}
