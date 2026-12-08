import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { usePageTitle } from "@/hooks/use-page-title";
import { useLang } from "@/lib/i18n";

const Privacy = () => {
  const { t } = useLang();
  usePageTitle(t.titlePrivacy);
  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a] font-sans selection:bg-black selection:text-white flex flex-col">
      <SiteHeader darkTrigger />
      <main className="flex-1 py-24 md:py-32">
        <div className="container mx-auto px-6 max-w-3xl">
          <h1 className="font-serif text-5xl md:text-6xl mb-4 font-medium text-center">
            {t.privacyTitle}
          </h1>
          <p className="text-center text-sm text-gray-500 mb-12">
            {t.privacyUpdated}
          </p>
          <div className="prose prose-lg mx-auto text-gray-700 font-serif leading-relaxed space-y-6">
            <p>{t.privacyIntro}</p>
            <h2 className="font-serif text-2xl font-bold text-[#1a1a1a] !mt-10">
              {t.privacyCollectTitle}
            </h2>
            <p>{t.privacyCollectBody}</p>
            <h2 className="font-serif text-2xl font-bold text-[#1a1a1a] !mt-10">
              {t.privacyUseTitle}
            </h2>
            <p>{t.privacyUseBody}</p>
            <p>{t.privacyContact}</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};

export default Privacy;
