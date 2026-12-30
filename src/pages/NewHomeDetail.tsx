import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PaymentEstimator } from "@/components/site/payment/PaymentEstimator";
import { PaymentSummary } from "@/components/site/payment/PaymentSummary";
import { MobileEstimateBar } from "@/components/site/payment/MobileEstimateBar";
import { usePaymentScenario } from "@/components/site/payment/usePaymentScenario";
import { showcaseSubject } from "@/lib/finance/subjects";
import { formatIsoDate, useFinanceCopy, type FinanceCopy } from "@/lib/finance/copy";
import type { AssessmentInfo, DuesInfo } from "@/lib/finance/types";
import { HomeSpecsRow } from "@/components/site/HomeSpecsRow";
import { NewHomeGallery } from "@/components/site/NewHomeGallery";
import { Reveal } from "@/components/site/Reveal";
import { useShowcaseDetail } from "@/lib/showcaseHomes";
import { formatCurrency } from "@/lib/mortgage";
import { usePageTitle } from "@/hooks/use-page-title";
import { fill, useLang } from "@/lib/i18n";
import { localizeNewHome } from "@/data/publicCopy";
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

/** Public snapshot text derived from the same records the calculator uses. */
function snapshotDues(
  dues: DuesInfo | undefined,
  cmsText: string,
  c: FinanceCopy,
  locale: string,
): string {
  if (dues?.coverage === "none") return c.snapNone;
  const items = dues?.coverage === "listed" ? dues.items.filter((d) => d.status !== "unknown" && d.amount !== null) : [];
  if (items.length) {
    return items
      .map((d) => {
        const amt = d.amountHigh && d.amountHigh !== d.amount
          ? `${formatCurrency(d.amount ?? 0)}–${formatCurrency(d.amountHigh)}`
          : formatCurrency(d.amount ?? 0);
        const per = d.frequency === "monthly" ? `/${c.mo}` : ` (${d.frequency})`;
        const tag = d.status === "verified" && d.checkedAt
          ? fillTag(c.snapVerified, formatIsoDate(d.checkedAt, locale))
          : c.status[d.status];
        return `${d.label} ${amt}${per} · ${tag}`;
      })
      .join("; ");
  }
  if (cmsText.trim()) return `${c.snapPending}. ${fill(c.snapMarketing, { text: cmsText.trim() })}`;
  return c.snapPending;
}

function snapshotAssessments(
  a: AssessmentInfo | undefined,
  cmsText: string,
  c: FinanceCopy,
  locale: string,
): string {
  if (a?.coverage === "none") return c.snapNone;
  const items = a?.coverage === "listed" ? a.items.filter((i) => i.status !== "unknown" && i.annualAmount !== null) : [];
  if (items.length)
    return items
      .map((i) => {
        const tag = i.status === "verified" && i.checkedAt
          ? fillTag(c.snapVerified, formatIsoDate(i.checkedAt, locale))
          : c.status[i.status];
        return `${i.label} ${formatCurrency(i.annualAmount ?? 0)}/${locale.startsWith("es") ? "año" : "yr"} · ${tag}`;
      })
      .join("; ");
  if (cmsText.trim()) return `${c.snapPending}. ${fill(c.snapMarketing, { text: cmsText.trim() })}`;
  return c.snapPending;
}

function fillTag(template: string, date: string) {
  return template.replace("{date}", date);
}

const NewHomeDetail = () => {
  const { slug } = useParams();
  const { t, lang } = useLang();
  const { data: rawHome, isLoading } = useShowcaseDetail(slug);
  const home = rawHome ? localizeNewHome(rawHome, lang) : undefined;
  usePageTitle(home ? home.title : t.titleShowcase);
  const { c, locale } = useFinanceCopy();
  const subject = useMemo(() => (rawHome ? showcaseSubject(rawHome) : null), [rawHome]);
  const payment = usePaymentScenario(subject, { syncUrl: true });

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
  const fin = payment.resolved?.record ?? rawHome?.financials;

  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a] pb-20 md:pb-0">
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
                  size="detail"
                  className="mb-5"
                />
                <PaymentSummary
                  state={payment}
                  targetId="payment-estimate"
                  className="mb-8 max-w-md"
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
                    <Snap
                      label={t.labelHoa}
                      value={snapshotDues(fin?.hoa, home.hoa, c, locale)}
                    />
                    <Snap
                      label={t.labelAssessments}
                      value={snapshotAssessments(
                        fin?.assessments,
                        home.specialAssessments,
                        c,
                        locale,
                      )}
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
              <PaymentEstimator
                id="payment-estimate"
                state={payment}
                variant="sidebar"
                title={t.estimatePayment}
                showLinkToFull
                showCompare
                verifyHref={askSnh}
                verifyExternal
                className="scroll-mt-40"
              />
            </div>
          </div>
        </div>
      </section>
      <SiteFooter showLicense={false} />
      <MobileEstimateBar
        state={payment}
        targetId="payment-estimate"
        cta={{ href: askSnh, label: c.askBuilderShort, external: true }}
      />
    </div>
  );
};

export default NewHomeDetail;
