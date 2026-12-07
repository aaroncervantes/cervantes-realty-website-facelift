import { Link } from "react-router-dom";
import type { NewHome } from "@/data/newHomes";
import { HomeSpecsRow } from "@/components/site/HomeSpecsRow";
import { formatCurrency } from "@/lib/mortgage";
import { useLang } from "@/lib/i18n";
import { localizeNewHome } from "@/data/publicCopy";

export function NewHomeCard({ home }: { home: NewHome }) {
  const { t, lang } = useLang();
  const localized = localizeNewHome(home, lang);
  const priceLine = localized.priceLabel
    ? localized.priceLabel
    : `${t.fromPrice} ${formatCurrency(localized.fromPrice)}`;
  const hasPhoto = Boolean(localized.image);

  return (
    <Link to={`/new-homes/${localized.slug}`} className="block group">
      <article className="overflow-hidden border border-gray-200 bg-white hover:border-[#c9a84c]/60 transition-colors">
        <div className="relative aspect-[4/3] overflow-hidden bg-[#ebe6df]">
          {hasPhoto ? (
            <img
              src={localized.image}
              alt={localized.title}
              className="w-full h-full object-cover cr-card-img"
              loading="lazy"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-2">
                SoCal’s New Homes
              </p>
              <p className="font-serif text-lg text-[#1a1a1a]/70">
                {t.photosComingSoon}
              </p>
            </div>
          )}
          <div className="absolute top-3 left-3">
            <span className="px-3 py-1 text-[10px] uppercase tracking-wider font-bold text-white bg-black/60 backdrop-blur-sm">
              {t.showcaseBadge}
            </span>
          </div>
        </div>
        <div className="p-5">
          <h3 className="text-xl font-serif font-medium text-[#1a1a1a] group-hover:text-[#c9a84c] transition-colors mb-2">
            {localized.title}
          </h3>
          <p className="font-serif text-lg font-medium tracking-tight tabular-nums text-[#1a1a1a]">
            {priceLine}
          </p>
          <HomeSpecsRow
            beds={localized.beds}
            baths={localized.baths}
            sqft={localized.sqft}
            size="card"
            className="mt-2"
          />
        </div>
      </article>
    </Link>
  );
}
