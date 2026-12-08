import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { usePageTitle } from "@/hooks/use-page-title";
import { useLang } from "@/lib/i18n";

const Support = () => {
  const { t } = useLang();
  usePageTitle(t.titleSupport);
  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a] font-sans selection:bg-black selection:text-white flex flex-col">
      <SiteHeader darkTrigger />
      <main className="flex-1 py-24 md:py-32">
        <div className="container mx-auto px-6 max-w-3xl text-center">
          <h1 className="font-serif text-5xl md:text-6xl mb-8 font-medium">
            {t.supportTitle}
          </h1>
          <p className="text-lg text-gray-600 font-serif italic mb-12 max-w-2xl mx-auto">
            {t.supportLead}
          </p>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 md:p-14 text-left">
            <h2 className="font-serif text-2xl font-bold mb-4">
              {t.supportNeedHelp}
            </h2>
            <p className="text-gray-600 mb-8 leading-relaxed">{t.supportBody}</p>
            <a
              href="/contact"
              className="inline-block bg-[#1a1a1a] text-white px-8 py-4 text-sm font-semibold hover:bg-[#c9a84c] transition-colors uppercase tracking-wider rounded"
            >
              {t.supportContactCta}
            </a>
            <p className="text-sm text-gray-500 mt-8">{t.supportReplyNote}</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};

export default Support;
