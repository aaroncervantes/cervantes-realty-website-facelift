import { Link, useParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { MortgageCalculator } from "@/components/site/MortgageCalculator";
import { CollaborationMark } from "@/components/site/CollaborationMark";
import { HomeSpecsRow } from "@/components/site/HomeSpecsRow";
import { NewHomeGallery } from "@/components/site/NewHomeGallery";
import { Reveal } from "@/components/site/Reveal";
import { useShowcaseDetail } from "@/lib/showcaseHomes";
import { paymentDefaultsForNewHome } from "@/lib/communityCosts";
import {
  calcMortgage,
  DEFAULT_TERM_YEARS,
  formatCurrency,
  NEW_HOME_DOWN_PERCENT,
  NEW_HOME_RATE,
} from "@/lib/mortgage";
import { usePageTitle } from "@/hooks/use-page-title";
import { useLang } from "@/lib/i18n";
import { snhQuestionnaire } from "@/lib/site";

function Snap({ label, value }: { label: string; value: string }) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">
        {label}
      </dt>
      <dd className="text-sm font-semibold text-[#1a1a1a] mt-1">{trimmed}</dd>
    </div>
  );
}

const NewHomeDetail = () => {
  const { slug } = useParams();
  const { t } = useLang();
  const { data: home, isLoading } = useShowcaseDetail(slug);
  usePageTitle(home ? home.title : "Showcase");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f7f5f2] flex items-center justify-center text-gray-500 text-sm">
        {t.showcaseLoading}
      </div>
    );
  }

  if (!home) {
    return (
      <div className="min-h-screen bg-[#f7f5f2] flex items-center justify-center text-gray-500 text-sm">
        {t.showcaseNotFound}{" "}
        <Link to="/new-homes" className="underline ml-2">
          {t.showcaseBack}
        </Link>
      </div>
    );
  }

  const priceRange =
    home.priceLabel ||
    (home.priceHigh
      ? `${formatCurrency(home.fromPrice)} – ${formatCurrency(home.priceHigh)}`
      : `${t.fromPrice} ${formatCurrency(home.fromPrice)}`);
  const askSnh = snhQuestionnaire("new-homes");
  const costs = paymentDefaultsForNewHome(home);
  const est = calcMortgage({
    price: home.fromPrice,
    downPayment: (home.fromPrice * NEW_HOME_DOWN_PERCENT) / 100,
    ratePercent: NEW_HOME_RATE,
    termYears: DEFAULT_TERM_YEARS,
    includeTaxIns: true,
    includeMip: Boolean(costs.includeMip),
    hoaMonthly: costs.hoaMonthly,
    taxRateAnnual: costs.taxRatePercent / 100,
  });
  // Match card rounding so detail + cards stay aligned (~$9,241 → $9,200)
  const estMonthly = Math.round(est.monthlyTotal / 100) * 100;

  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a]">
      <SiteHeader />
      <NewHomeGallery home={home} />
      <section className="pt-5 pb-12 md:pt-6 md:pb-16">
        <div className="container mx-auto px-6 max-w-7xl">
          <Link
            to="/new-homes"
            className="text-xs font-bold uppercase tracking-wider text-gray-500 hover:text-[#c9a84c]"
          >
            {t.showcaseBackShort}
          </Link>
          <div className="grid lg:grid-cols-3 gap-10 mt-5 md:mt-6 items-start">
            <div className="lg:col-span-2 space-y-10 min-w-0">
              {home.videoUrl && (
                <div className="aspect-video overflow-hidden border border-gray-200">
                  <iframe
                    title={`${home.title} video`}
                    src={home.videoUrl}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
              <div>
                <CollaborationMark compact className="mb-3" />
                <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-2">
                  {home.area} · {home.style}
                </p>
                <h1 className="font-serif text-4xl md:text-5xl mb-4">
                  {home.title}
                </h1>
                <p className="font-serif text-2xl md:text-3xl font-medium tracking-tight tabular-nums mb-3">
                  {priceRange}
                </p>
                <HomeSpecsRow
                  beds={home.beds}
                  baths={home.baths}
                  sqft={home.sqft}
                  estPayment={estMonthly}
                  size="detail"
                  className="mb-8"
                />
                <p className="text-lg text-gray-700 leading-relaxed max-w-2xl mb-10">
                  {home.blurb}
                </p>

                <Reveal>
                  <h2 className="font-serif text-2xl mb-5">
                    {t.communitySnapshot}
                  </h2>
                  <dl className="grid grid-cols-2 gap-x-8 gap-y-6 mb-4 max-w-2xl">
                    <Snap label={t.labelGeneralArea} value={home.area} />
                    <Snap label={t.labelPriceRange} value={priceRange} />
                    <Snap label={t.labelBeds} value={home.beds} />
                    <Snap label={t.labelBaths} value={home.baths} />
                    <Snap label={t.labelSqft} value={home.sqft} />
                    <Snap label={t.labelStyle} value={home.style} />
                    <Snap label={t.labelHoa} value={home.hoa} />
                    <Snap
                      label={t.labelAssessments}
                      value={home.specialAssessments}
                    />
                    <Snap label={t.labelIncentives} value={home.incentives} />
                  </dl>
                </Reveal>

                <h2 className="font-serif text-2xl mb-3 mt-12">{t.whyBuyersTitle}</h2>
                <p className="text-gray-700 leading-relaxed max-w-2xl mb-10">
                  {home.whyBuyers}
                </p>

                <h2 className="font-serif text-2xl mb-4">{t.whyCompareTitle}</h2>
                <ul className="space-y-4 mb-10">
                  {home.compareToResale.map((line) => (
                    <li
                      key={line}
                      className="border-l-2 border-[#c9a84c] pl-4 text-gray-700 leading-relaxed"
                    >
                      {line}
                    </li>
                  ))}
                </ul>

                <div className="p-6 bg-[#1a1a1a] text-white">
                  <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-2">
                    {t.notCervantesListing}
                  </p>
                  <p className="text-sm text-white/80 leading-relaxed">
                    {t.notCervantesBody}
                  </p>
                  <p className="mt-4 text-xs text-white/50 leading-relaxed">
                    {t.showcasePriceNote}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-4">
                    <a
                      href={askSnh}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-white text-black px-6 py-3 text-xs font-bold uppercase tracking-wider hover:bg-gray-100"
                    >
                      {t.contactSnh}
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                    </a>
                    <Link
                      to="/compare"
                      className="border border-white/40 px-6 py-3 text-xs font-bold uppercase tracking-wider hover:bg-white/10"
                    >
                      {t.newVsResale}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:sticky lg:top-36">
              <MortgageCalculator
                key={home.slug}
                initialPrice={home.fromPrice}
                initialDownPercent={NEW_HOME_DOWN_PERCENT}
                initialRate={NEW_HOME_RATE}
                initialIncludeTaxIns
                initialTaxRatePercent={costs.taxRatePercent}
                includeMip={Boolean(costs.includeMip)}
                hoaMonthly={costs.hoaMonthly}
                variant="sidebar"
                title={t.estPaymentFrom}
                showLinkToFull
              />
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
};

export default NewHomeDetail;
