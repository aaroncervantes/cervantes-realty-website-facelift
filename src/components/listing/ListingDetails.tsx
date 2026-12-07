import { Link } from "react-router-dom";
import { ArrowRight, Mail, Phone } from "lucide-react";
import type { Listing } from "@/data/listings";
import { Reveal } from "@/components/site/Reveal";
import { ScheduleTour } from "@/components/site/ScheduleTour";
import { MortgageCalculator } from "@/components/site/MortgageCalculator";
import { DecisionNotes } from "@/components/listing/DecisionNotes";
import { getCityTaxRatePercent } from "@/lib/communityCosts";
import { buyTypeform } from "@/lib/typeform";
import { parsePrice } from "@/lib/mortgage";
import { fill, useLang } from "@/lib/i18n";

function Meta({
  label,
  value,
  gold = false,
}: {
  label: string;
  value: string;
  gold?: boolean;
}) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-gray-400 font-medium">
        {label}
      </dt>
      <dd
        className={`text-sm font-semibold mt-0.5 ${gold ? "text-[#c9a84c]" : "text-[#1a1a1a]"}`}
      >
        {value}
      </dd>
    </div>
  );
}

function FeatureGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-xs uppercase tracking-widest font-bold text-[#c9a84c] mb-5 pb-2 border-b border-gray-200">
        {title}
      </h3>
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5">
        {children}
      </dl>
    </div>
  );
}

function Feature({
  label,
  value,
  full = false,
}: {
  label: string;
  value: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <dt className="text-[11px] uppercase tracking-wider text-gray-400 font-medium">
        {label}
      </dt>
      <dd className="text-sm font-semibold text-[#1a1a1a] mt-0.5">{value}</dd>
    </div>
  );
}

function LocationBlock({ listing }: { listing: Listing }) {
  const { t } = useLang();
  const q = `${listing.address}, ${listing.cityStateZip}`;
  return (
    <div>
      <h2 className="font-serif text-2xl md:text-3xl font-bold mb-2 text-[#1a1a1a]">
        {t.locationHeading}
      </h2>
      <p className="text-sm text-gray-600 mb-5">
        {listing.address}, {listing.cityStateZip}
      </p>
      <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
        <iframe
          title={`Map of ${listing.address}`}
          src={`https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed`}
          className="w-full h-[360px] border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
        <Meta
          label={t.neighborhoodLabel}
          value={listing.features.details.neighborhood}
        />
        <Meta
          label={t.architectureLabel}
          value={listing.features.details.architectureStyle}
        />
        <Meta label={t.viewLabel} value={listing.features.details.viewDescription} />
      </div>
      <a
        href={`https://maps.google.com/?q=${encodeURIComponent(q)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 mt-6 text-xs font-bold uppercase tracking-wider text-[#1a1a1a] hover:text-[#c9a84c] transition-colors"
      >
        {t.openInMaps}
        <ArrowRight className="w-3.5 h-3.5" />
      </a>
    </div>
  );
}

function SidebarCTA({
  listing,
  isClosed,
}: {
  listing: Listing;
  isClosed: boolean;
}) {
  const { t } = useLang();
  if (isClosed) {
    const seller = listing.badges.some((b) => /seller/i.test(b));
    const neighborhood = listing.features.details.neighborhood;
    return (
      <div className="bg-[#1a1a1a] text-white rounded-2xl p-6 shadow-xl">
        <span className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold">
          {t.recentlySold}
        </span>
        <h3 className="font-serif text-2xl font-bold mt-2 mb-2">
          {t.thisHomeSold}
        </h3>
        <p className="text-sm text-gray-300 mb-5 leading-relaxed">
          {fill(seller ? t.soldBodySeller : t.soldBodyBuyer, {
            neighborhood,
          })}
        </p>
        <a
          href={buyTypeform("listing")}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full bg-[#c9a84c] text-white py-3.5 rounded-lg text-xs font-bold uppercase tracking-wider text-center hover:opacity-90 transition-opacity mb-3"
        >
          {t.getHomeLikeThis}
        </a>
        <a
          href={`mailto:${listing.agent.email}`}
          className="block w-full border border-gray-600 text-white py-3.5 rounded-lg text-xs font-bold uppercase tracking-wider text-center hover:bg-white/5 transition-colors"
        >
          {t.askAaronArea}
        </a>
      </div>
    );
  }
  return <ScheduleTour address={listing.address} />;
}

function AgentCard({ listing }: { listing: Listing }) {
  const { t } = useLang();
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-center gap-4">
        <img
          src={listing.agent.image}
          alt={listing.agent.name}
          className="w-16 h-16 rounded-full object-cover border-2 border-[#c9a84c] shrink-0"
        />
        <div className="min-w-0">
          <span className="text-[10px] text-[#c9a84c] font-bold uppercase tracking-wider block">
            {t.listingAgent}
          </span>
          <h4 className="font-serif font-bold text-base text-[#1a1a1a] truncate">
            {listing.agent.name}
          </h4>
          <p className="text-xs text-gray-500 font-medium truncate">
            {listing.agent.role}
          </p>
        </div>
      </div>
      <div className="flex gap-2 mt-5">
        <a
          href={`mailto:${listing.agent.email}`}
          className="flex-1 flex items-center justify-center gap-2 bg-[#1a1a1a] text-white py-3 rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a84c] transition-colors"
        >
          <Mail className="w-4 h-4" /> {t.emailShort}
        </a>
        {listing.agent.phone && (
          <a
            href={`tel:${listing.agent.phone.replace(/[^0-9+]/g, "")}`}
            className="flex-1 flex items-center justify-center gap-2 border border-gray-300 py-3 rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-gray-50 transition-colors"
          >
            <Phone className="w-4 h-4" /> {t.callShort}
          </a>
        )}
      </div>
    </div>
  );
}

export function ListingBody({
  listing,
  isClosed,
}: {
  listing: Listing;
  isClosed: boolean;
}) {
  const { t } = useLang();
  return (
    <section className="py-12 md:py-16 bg-[#f7f5f2]">
      <div className="container mx-auto px-6 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-2 space-y-14">
            <Reveal id="overview-section" className="scroll-mt-40">
              <div className="space-y-10">
                <div>
                  <h2 className="font-serif text-2xl md:text-3xl font-bold mb-4 text-[#1a1a1a]">
                    {t.aboutThisHome}
                  </h2>
                  <p className="text-gray-700 leading-relaxed text-base md:text-lg max-w-2xl mb-6">
                    {listing.description}
                  </p>
                  <Link
                    to={`/listing/${listing.id}/brief`}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1a1a1a] hover:text-[#c9a84c] transition-colors"
                  >
                    {t.viewPropertyBrief}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <DecisionNotes listing={listing} />
                <div>
                  <h3 className="text-xs uppercase tracking-widest font-bold text-[#c9a84c] mb-5 pb-2 border-b border-gray-200">
                    {t.overviewLabel}
                  </h3>
                  <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-5">
                    <Meta
                      label={t.propertyTypeLabel}
                      value={listing.overview.propertyType}
                    />
                    <Meta label={t.mlsIdLabel} value={listing.overview.mlsId} />
                    <Meta
                      label={t.statusLabel}
                      value={listing.overview.status}
                      gold
                    />
                    <Meta
                      label={t.lastUpdatedLabel}
                      value={listing.overview.lastUpdated}
                    />
                    <Meta label={t.locationHeading} value={listing.address} />
                  </dl>
                </div>
              </div>
            </Reveal>

            <Reveal id="features-section" className="scroll-mt-40">
              <div>
                <h2 className="font-serif text-2xl md:text-3xl font-bold mb-8 text-[#1a1a1a]">
                  {t.featuresAmenities}
                </h2>
                <div className="space-y-10">
                  <FeatureGroup title={t.interiorFeatures}>
                    <Feature
                      label={t.bedroomsLabel}
                      value={listing.features.interior.bedrooms}
                    />
                    <Feature
                      label={t.bathroomsLabel}
                      value={listing.features.interior.fullBaths}
                    />
                    <Feature
                      label={t.flooringLabel}
                      value={listing.features.interior.flooring}
                    />
                    <Feature
                      label={t.appliancesLabel}
                      value={listing.features.interior.appliances}
                    />
                    <Feature
                      label={t.otherInteriorLabel}
                      value={listing.features.interior.otherFeatures}
                      full
                    />
                  </FeatureGroup>
                  <FeatureGroup title={t.exteriorFeatures}>
                    <Feature
                      label={t.storiesLabel}
                      value={listing.features.exterior.stories}
                    />
                    <Feature
                      label={t.garageParkingLabel}
                      value={listing.features.exterior.garageSpaces}
                    />
                    <Feature
                      label={t.waterSourceLabel}
                      value={listing.features.exterior.waterSource}
                    />
                    <Feature
                      label={t.airHeatLabel}
                      value={listing.features.exterior.airConditioning}
                    />
                    <Feature
                      label={t.otherExteriorLabel}
                      value={listing.features.exterior.otherFeatures}
                      full
                    />
                  </FeatureGroup>
                  <FeatureGroup title={t.locationDetails}>
                    <Feature
                      label={t.neighborhoodLabel}
                      value={listing.features.details.neighborhood}
                    />
                    <Feature
                      label={t.architectureLabel}
                      value={listing.features.details.architectureStyle}
                    />
                    <Feature
                      label={t.viewLabel}
                      value={listing.features.details.viewDescription}
                    />
                  </FeatureGroup>
                </div>
              </div>
            </Reveal>

            <Reveal id="location-section" className="scroll-mt-40">
              <LocationBlock listing={listing} />
            </Reveal>
          </div>

          <div
            id="schedule-tour"
            className="space-y-6 scroll-mt-40 lg:sticky lg:top-40 lg:self-start lg:max-h-[calc(100vh-184px)] lg:overflow-y-auto no-scrollbar"
          >
            <SidebarCTA listing={listing} isClosed={isClosed} />
            {!isClosed && (
              <MortgageCalculator
                key={listing.id}
                initialPrice={parsePrice(listing.price)}
                initialTaxRatePercent={getCityTaxRatePercent(
                  listing.cityStateZip || listing.overview.location,
                )}
                initialIncludeTaxIns
                variant="sidebar"
                title={t.paymentForHome}
                showLinkToFull
              />
            )}
            <AgentCard listing={listing} />
          </div>
        </div>
      </div>
    </section>
  );
}
