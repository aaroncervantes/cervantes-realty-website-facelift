import { useSearchParams } from "react-router-dom";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { NewHomeCard } from "@/components/site/NewHomeCard";
import { StaggerItem } from "@/components/site/StaggerItem";
import { CollaborationMark } from "@/components/site/CollaborationMark";
import { NewHomesQuestionnaireIntegration } from "@/components/site/NewHomesQuestionnaireIntegration";
import { usePublicShowcaseHomes } from "@/lib/showcaseHomes";
import { usePageTitle } from "@/hooks/use-page-title";
import { useLang } from "@/lib/i18n";

const NewHomes = () => {
  const { t } = useLang();
  usePageTitle(t.titleNewHomes);
  const [params] = useSearchParams();
  const fromIg = params.get("from") === "ig";
  const { data: homes = [], isLoading } = usePublicShowcaseHomes();

  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a]">
      <SiteHeader />
      <section className="pt-2 pb-16 md:pt-3 md:pb-24">
        <div className="container mx-auto px-6 max-w-[1400px]">
          <CollaborationMark compact className="mb-3" />
          <h1 className="font-serif text-4xl md:text-6xl mb-3">
            {t.newHomesTitle}
          </h1>
          <p className="text-gray-600 max-w-xl mb-10">{t.newHomesBrowseOnly}</p>

          {isLoading ? (
            <p className="text-sm text-gray-400 mb-16">{t.newHomesLoading}</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
              {homes.map((home, i) => (
                <StaggerItem key={home.id} index={i}>
                  <NewHomeCard home={home} />
                </StaggerItem>
              ))}
            </div>
          )}

          <NewHomesQuestionnaireIntegration
            source={fromIg ? "ig" : "new-homes"}
          />
        </div>
      </section>
      <SiteFooter showLicense={false} />
    </div>
  );
};

export default NewHomes;
