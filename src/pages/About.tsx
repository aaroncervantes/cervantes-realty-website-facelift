import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { usePageTitle } from "@/hooks/use-page-title";
import { useLang } from "@/lib/i18n";

const About = () => {
  const { t } = useLang();
  usePageTitle(t.titleAbout);
  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a] font-sans selection:bg-black selection:text-white flex flex-col">
      <SiteHeader darkTrigger />
      <main className="flex-1 py-24 md:py-32">
        <div className="container mx-auto px-6 max-w-3xl">
          <h1 className="font-serif text-5xl md:text-6xl mb-8 font-medium text-center">
            {t.aboutTitle}
          </h1>
          <div className="prose prose-lg mx-auto text-gray-700 font-serif leading-relaxed">
            <p className="mb-6">{t.aboutP1}</p>
            <p className="mb-6">{t.aboutP2}</p>
            <p>{t.aboutP3}</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};

export default About;
