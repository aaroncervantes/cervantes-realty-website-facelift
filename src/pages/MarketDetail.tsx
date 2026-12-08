import { Link, useParams } from "react-router-dom";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { MortgageCalculator } from "@/components/site/MortgageCalculator";
import { getCityTaxRatePercent } from "@/lib/communityCosts";
import { getMarket } from "@/data/markets";
import { localizeMarket } from "@/data/publicCopy";
import { buyTypeform } from "@/lib/typeform";
import { usePageTitle } from "@/hooks/use-page-title";
import { useLang, fill } from "@/lib/i18n";

const MarketDetail = () => {
  const { t, lang } = useLang();
  const { slug } = useParams();
  const rawMarket = slug ? getMarket(slug) : undefined;
  const market = rawMarket ? localizeMarket(rawMarket, lang) : undefined;
  usePageTitle(market ? market.name : t.titleMarket);

  if (!market) {
    return (
      <div className="min-h-screen bg-[#f7f5f2] flex items-center justify-center text-sm text-gray-500">
        {t.marketNotFound}{" "}
        <Link to="/markets" className="underline ml-2">
          {t.marketsAll}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a]">
      <SiteHeader />
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-6 max-w-7xl">
          <Link
            to="/markets"
            className="text-xs font-bold uppercase tracking-wider text-gray-500 hover:text-[#c9a84c]"
          >
            {t.marketsBack}
          </Link>
          <div className="grid lg:grid-cols-3 gap-10 mt-8 items-start">
            <div className="lg:col-span-2 space-y-10">
              <div className="aspect-[16/10] overflow-hidden">
                <img
                  src={market.image}
                  alt={market.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-2">
                  {market.region}
                </p>
                <h1 className="font-serif text-4xl md:text-5xl mb-4">
                  {market.name}
                </h1>
                <p className="text-lg text-gray-700 leading-relaxed mb-4">
                  {market.vibe}
                </p>
                <p className="text-sm text-gray-500 mb-10">{market.median}</p>
                <ul className="space-y-4 mb-12">
                  {market.bullets.map((b) => (
                    <li
                      key={b}
                      className="border-l-2 border-[#c9a84c] pl-4 text-gray-700"
                    >
                      {b}
                    </li>
                  ))}
                </ul>

                <h2 className="font-serif text-3xl mb-3">
                  {t.localPerspective}
                </h2>
                <p className="text-xs text-gray-400 mb-6">
                  {t.contentReviewed} {market.reviewedDate}
                </p>
                <div className="space-y-6 mb-10">
                  {market.localPerspective.map((p) => (
                    <p
                      key={p.slice(0, 32)}
                      className="text-gray-700 leading-relaxed border-b border-gray-100 pb-6 last:border-0"
                    >
                      {p}
                    </p>
                  ))}
                </div>

                <div className="flex flex-wrap gap-4">
                  <a
                    href={buyTypeform("market")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-[#1a1a1a] text-white px-8 py-4 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a84c]"
                  >
                    {fill(t.talkMarketWithUs, { name: market.name })}
                  </a>
                  <Link
                    to="/compare"
                    className="border border-[#1a1a1a] px-8 py-4 text-xs font-bold uppercase tracking-wider hover:border-[#c9a84c]"
                  >
                    {t.newVsResale}
                  </Link>
                </div>
              </div>
            </div>
            <div className="lg:sticky lg:top-36">
              <MortgageCalculator
                key={market.slug}
                initialPrice={market.samplePrice}
                initialTaxRatePercent={getCityTaxRatePercent(
                  market.slug || market.name,
                )}
                initialIncludeTaxIns
                variant="sidebar"
                title={fill(t.samplePayment, { name: market.name })}
                showLinkToFull
                showPreapproval
              />
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
};

export default MarketDetail;
