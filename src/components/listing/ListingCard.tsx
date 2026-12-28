import { Camera } from "lucide-react";
import { Link } from "react-router-dom";
import type { Listing } from "@/data/listings";
import { isClosedListing } from "@/lib/listings";
import { StatusPill } from "@/components/listing/StatusPill";
import { useMemo } from "react";
import { formatCurrency } from "@/lib/mortgage";
import { fill, useLang, type Strings } from "@/lib/i18n";
import { listingSubject } from "@/lib/finance/subjects";
import { useFinanceCopy } from "@/lib/finance/copy";
import { missingText } from "@/components/site/payment/PaymentEstimator";
import { useHousingEstimate } from "@/components/site/payment/useHousingEstimate";
import { formatDownPercent } from "@/components/site/payment/controls";
import { formatRatePercent } from "@/lib/finance/rates";

function localizeBadge(badge: string, t: Strings): string {
  const key = badge.trim().toLowerCase();
  if (key === "represented buyer") return t.badgeRepBuyer;
  if (key === "represented seller") return t.badgeRepSeller;
  if (key === "representing buyer") return t.badgeRepingBuyer;
  if (key === "representing seller") return t.badgeRepingSeller;
  return badge;
}

export function ListingCard({ listing }: { listing: Listing }) {
  const { t } = useLang();
  const { c } = useFinanceCopy();
  const closed = isClosedListing(listing);
  const subject = useMemo(() => (closed ? null : listingSubject(listing)), [closed, listing]);
  const { resolved, total } = useHousingEstimate(subject);
  const showEst = !!resolved;
  const estLine = resolved
    ? fill(resolved.result.isSubtotal ? c.cardSubtotal : c.cardHousing, {
        amount: formatCurrency(total),
        down: formatDownPercent(resolved.result.downPercent),
        rate: formatRatePercent(resolved.rate.used),
      })
    : "";
  const estTitle = resolved?.result.missing.map((l) => missingText(l, resolved.meta, c)).join(" · ");

  return (
    <Link to={`/listing/${listing.id}`} className="flex h-full w-full group">
      <article className="flex h-full w-full flex-col overflow-hidden border border-gray-200 bg-white hover:border-[#c9a84c]/60 transition-colors">
        <div className="relative aspect-[4/3] shrink-0 overflow-hidden">
          <img
            src={listing.image}
            alt={listing.address}
            className="w-full h-full object-cover cr-card-img"
          />
          <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
            <StatusPill listing={listing} />
            {listing.badges.slice(0, 1).map((badge, i) => (
              <span
                key={i}
                className="px-3 py-1 text-[10px] uppercase tracking-wider font-bold text-white bg-black/60 backdrop-blur-sm"
              >
                {localizeBadge(badge, t)}
              </span>
            ))}
          </div>
          <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white px-2 py-1 text-xs flex items-center gap-1">
            <Camera className="w-3.5 h-3.5" />
            <span>{listing.photosCount}</span>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="text-2xl font-bold text-[#1a1a1a] group-hover:text-[#c9a84c] transition-colors mb-1">
            {listing.price}
          </h3>
          <p
            className={`text-xs mb-2 min-h-[1.25rem] ${showEst ? "text-gray-500" : "invisible"}`}
            aria-hidden={!showEst}
            title={estTitle || undefined}
            data-testid="card-estimate"
          >
            {estLine}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-[#1a1a1a] mb-2">
            <span>
              {listing.beds} {t.beds}
            </span>
            <span className="text-gray-300">•</span>
            <span>
              {listing.baths} {t.baths}
            </span>
            <span className="text-gray-300">•</span>
            <span>{listing.sqft}</span>
          </div>
          <p className="mt-auto text-sm text-gray-600 break-words">
            {listing.address}
            {listing.cityStateZip ? `, ${listing.cityStateZip}` : ""}
          </p>
        </div>
      </article>
    </Link>
  );
}
