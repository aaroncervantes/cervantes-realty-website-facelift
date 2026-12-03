import { buildHomeSpecParts, type HomeSpecInput } from "@/lib/homeSpecs";
import { useLang } from "@/lib/i18n";

type Size = "detail" | "card";

export function HomeSpecsRow({
  beds,
  baths,
  sqft,
  fullBaths,
  halfBaths,
  size = "detail",
  className = "",
}: HomeSpecInput & {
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

  if (parts.length === 0) return null;

  const typeClass =
    size === "detail"
      ? "text-[13px] md:text-sm tracking-[0.14em]"
      : "text-[11px] tracking-[0.12em]";

  return (
    <p
      className={`flex flex-wrap items-baseline min-w-0 font-medium uppercase text-[#3d3a35] tabular-nums ${typeClass} ${className}`}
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
  );
}
