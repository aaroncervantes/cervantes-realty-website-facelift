import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  usePublicListings,
  enclosedInventory,
  listingStatusKind,
} from "@/lib/listings";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ProofStrip } from "@/components/site/ProofStrip";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ListingCard } from "@/components/listing/ListingCard";
import { NewHomeCard } from "@/components/site/NewHomeCard";
import { ServiceAreas } from "@/components/site/ServiceAreas";
import { CollaborationMark } from "@/components/site/CollaborationMark";
import { StaggerItem } from "@/components/site/StaggerItem";
import { usePublicShowcaseHomes } from "@/lib/showcaseHomes";
import { usePageTitle } from "@/hooks/use-page-title";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useLang } from "@/lib/i18n";
import {
  ENCLOSED_DOOR_IMAGE,
  HERO_IMAGE,
  SITE_OG_IMAGE,
  SNH_DOOR_IMAGE,
  SOLD_HOME_IMAGE,
} from "@/lib/site";

const Index = () => {
  const { t } = useLang();
  usePageTitle({ title: t.heroTitle, image: SITE_OG_IMAGE });
  const { data, isLoading } = usePublicListings();
  const { data: showcaseHomes = [] } = usePublicShowcaseHomes();
  const listings = data || [];
  const enclosed = enclosedInventory(listings).slice(0, 8);
  const actives = enclosed.filter((l) => listingStatusKind(l) !== "closed");
  const showcase = showcaseHomes.slice(0, 3);
  const reduced = usePrefersReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const [heroIn, setHeroIn] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setHeroIn(true);
      return;
    }
    const id = requestAnimationFrame(() => setHeroIn(true));
    return () => cancelAnimationFrame(id);
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    const section = heroRef.current;
    const media = mediaRef.current;
    if (!section || !media) return;

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = section.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, -rect.top / (rect.height || 1)));
        // Soft parallax — a few percent only
        media.style.transform = `translate3d(0, ${progress * 12}%, 0) scale(1.06)`;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced]);

  const newBuildImage = showcase.find((home) => Boolean(home.image))?.image || "";
  const soldImage =
    enclosed.find(
      (listing) => listingStatusKind(listing) === "closed" && listing.image,
    )?.image || SOLD_HOME_IMAGE;

  const tools = [
    {
      to: "/calculator",
      title: t.homeToolCalcTitle,
      copy: t.homeToolCalcCopy,
      photos: [{ src: HERO_IMAGE, position: "object-[center_42%]" }],
    },
    {
      to: "/compare",
      title: t.homeToolCompareTitle,
      copy: t.homeToolCompareCopy,
      photos: [
        { src: ENCLOSED_DOOR_IMAGE, position: "object-center" },
        { src: newBuildImage, position: "object-[center_40%]" },
      ],
    },
    {
      to: "/sell",
      title: t.homeToolSellTitle,
      copy: t.homeToolSellCopy,
      photos: [{ src: soldImage, position: "object-[center_45%]" }],
    },
  ] as const;

  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#1a1a1a] font-sans selection:bg-black selection:text-white">
      <SiteHeader />

      <section
        ref={heroRef}
        className="relative h-[min(88vh,920px)] min-h-[560px] flex items-end md:items-center justify-center overflow-hidden"
      >
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div
            ref={mediaRef}
            className={`absolute inset-[-8%] cr-hero-media ${
              reduced
                ? ""
                : "animate-[cr-kenburns_28s_ease-in-out_infinite_alternate]"
            }`}
          >
            <img
              src={HERO_IMAGE}
              alt=""
              className="w-full h-full object-cover object-[center_40%]"
              fetchPriority="high"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />
        </div>
        <div className="cr-hero-copy relative z-10 text-center px-6 pb-14 pt-4 md:pb-0 md:pt-0 max-w-5xl w-full">
          <h1
            className={`font-serif text-6xl sm:text-7xl md:text-8xl lg:text-[6.75rem] cr-hero-letter cr-hero-letter-shadow font-medium tracking-tight cr-hero-brand ${
              heroIn ? "cr-hero-brand-in" : ""
            }`}
          >
            {t.heroBrand}
          </h1>
          <p
            className={`mt-4 md:mt-5 font-serif text-lg sm:text-xl md:text-2xl cr-hero-letter cr-hero-letter-shadow cr-hero-headline ${
              heroIn ? "cr-hero-headline-in" : ""
            }`}
          >
            {t.heroTitle}
          </p>
          <div
            className={`mt-8 md:mt-10 flex flex-col sm:flex-row items-center gap-4 sm:gap-8 justify-center cr-hero-cta ${
              heroIn ? "cr-hero-cta-in" : ""
            }`}
          >
            <Link
              to="/homes"
              className="bg-[#c9a84c] text-[#1a1a1a] px-8 py-4 text-sm font-semibold hover:bg-[#d4b65e] transition-colors uppercase tracking-wider"
            >
              {t.heroEnclosedCta}
            </Link>
            <Link
              to="/new-homes"
              className="bg-[#f7f5f2] text-[#1a1a1a] px-8 py-4 text-sm font-semibold hover:bg-white transition-colors uppercase tracking-wider"
            >
              {t.heroNewCta}
            </Link>
          </div>
          <div
            className={`mt-8 md:mt-10 flex flex-col items-center gap-4 cr-hero-footer ${
              heroIn ? "cr-hero-footer-in" : ""
            }`}
          >
            <p className="text-sm md:text-base cr-hero-letter cr-hero-letter-shadow max-w-xl mx-auto leading-relaxed">
              {t.heroSub}
            </p>
            <a
              href="#home-doors"
              className="group inline-flex flex-col items-center gap-2 text-[10px] uppercase tracking-[0.2em] transition-colors"
            >
              <span className="block h-px w-10 bg-[#c9a84c] group-hover:w-14 transition-all" />
              <span className="cr-hero-gold-label">{t.heroExplore}</span>
            </a>
          </div>
        </div>
      </section>

      <section
        id="home-doors"
        className="pt-12 pb-16 md:pt-16 md:pb-24 bg-[#f7f5f2] scroll-mt-20"
      >
        <div className="container mx-auto px-6 max-w-6xl">
          <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-3 text-center">
            {t.doorsEyebrow}
          </p>
          <h2 className="font-serif text-2xl md:text-3xl text-center text-[#1a1a1a] mb-8 md:mb-10">
            {t.doorsTitle}
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Link
              to="/homes"
              className="group relative min-h-[280px] overflow-hidden bg-[#1e1e1e] text-white"
            >
              <img
                src={ENCLOSED_DOOR_IMAGE}
                alt=""
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover opacity-50 cr-card-img"
              />
              <div className="relative z-10 p-10 md:p-14 flex flex-col justify-end h-full min-h-[280px]">
                <h3 className="font-serif text-3xl md:text-4xl mb-3">
                  {t.enclosedTitle}
                </h3>
                <p className="text-white/80 text-sm max-w-sm">
                  {t.enclosedBody}
                </p>
              </div>
            </Link>
            <Link
              to="/new-homes"
              className="group relative min-h-[280px] overflow-hidden bg-[#1e1e1e] text-white"
            >
              {SNH_DOOR_IMAGE ? (
                <img
                  src={SNH_DOOR_IMAGE}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover opacity-50 cr-card-img"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#2a2a2a] to-[#1a1a1a]" />
              )}
              <div className="relative z-10 p-10 md:p-14 flex flex-col justify-end h-full min-h-[280px]">
                <h3 className="font-serif text-3xl md:text-4xl mb-3">
                  {t.showcaseTitle}
                </h3>
                <p className="text-white/80 text-sm max-w-sm">
                  {t.showcaseBody}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-white">
        <div className="container mx-auto px-6 max-w-[1400px]">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-2">
                {t.homesEyebrow}
              </p>
              <h2 className="text-3xl md:text-4xl font-serif text-[#1a1a1a]">
                {t.homesTitle}
              </h2>
            </div>
            <Link
              to="/homes"
              className="text-xs font-bold uppercase tracking-wider hover:text-[#c9a84c] transition-colors"
            >
              {t.homeViewAll}
            </Link>
          </div>
          {isLoading && (
            <p className="text-gray-400 text-sm py-8 text-center">
              {t.homesLoading}
            </p>
          )}
          {!isLoading && actives.length === 0 && (
            <div className="mb-8 border border-gray-200 p-8 bg-[#f7f5f2]">
              <p className="font-serif text-xl mb-2">{t.homesEmptyActiveTitle}</p>
              <p className="text-sm text-gray-600 mb-4">
                {t.homesEmptyActiveBody}
              </p>
              <Link
                to="/buy"
                className="text-xs font-bold uppercase tracking-wider underline"
              >
                {t.homesStartBuy}
              </Link>
            </div>
          )}
          {!isLoading && enclosed.length === 0 && (
            <p className="text-gray-400 text-sm py-8 text-center">
              {t.homesEmptyClosed}
            </p>
          )}
          <div className="grid items-stretch sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {enclosed.map((listing, i) => (
              <StaggerItem key={listing.id} index={i} className="h-full">
                <ListingCard listing={listing} />
              </StaggerItem>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-[#f7f5f2]">
        <div className="container mx-auto px-6 max-w-[1400px]">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-4">
            <div>
              <CollaborationMark className="mb-4" />
              <h2 className="text-3xl md:text-4xl font-serif text-[#1a1a1a]">
                {t.homeShowcasePopular}
              </h2>
            </div>
            <Link
              to="/new-homes"
              className="text-xs font-bold uppercase tracking-wider hover:text-[#c9a84c] transition-colors"
            >
              {t.homeBrowseShowcase}
            </Link>
          </div>
          <p className="text-sm text-gray-500 mb-10 max-w-2xl">
            {t.homeShowcaseNote}
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {showcase.map((home, i) => (
              <StaggerItem key={home.id} index={i}>
                <NewHomeCard home={home} />
              </StaggerItem>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-[#f7f5f2]">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-0 max-w-5xl mx-auto items-stretch">
            <div className="relative h-[400px] md:h-auto overflow-hidden">
              <video
                src="https://storage.googleapis.com/msgsndr/yvIB8uaPt79VRC8MA1HI/media/6977f3cda87beb5bbc21004e.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>
            <div className="bg-[#1e1e1e] text-white p-12 md:p-16 lg:p-20 flex flex-col justify-center items-start border-t border-[#c9a84c]/40">
              <h2 className="font-serif text-4xl md:text-5xl mb-6 font-medium">
                {t.sellEyebrow}
              </h2>
              <p className="text-lg md:text-xl font-serif italic mb-6 text-white/90 leading-relaxed">
                {t.homeConciergeBody}
              </p>
              <p className="text-sm text-[#c9a84c] font-serif italic mb-10">
                {t.homeConciergeQuote}
              </p>
              <Link
                to="/sell"
                className="bg-white text-black px-8 py-4 text-sm font-semibold hover:bg-gray-100 transition-colors uppercase tracking-wider"
              >
                {t.homeStartSelling}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ProofStrip />

      <section className="py-16 md:py-20 bg-white">
        <div className="container mx-auto px-6 max-w-5xl">
          <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-3 text-center">
            {t.homeToolsEyebrow}
          </p>
          <h2 className="font-serif text-3xl md:text-4xl text-center text-[#1a1a1a] mb-12">
            {t.homeToolsTitle}
          </h2>
          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {tools.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group flex h-full"
              >
                <article className="flex h-full w-full flex-col overflow-hidden border border-gray-200 bg-[#f7f5f2] hover:border-[#c9a84c]/70 transition-colors">
                  <div
                    className={`relative h-40 md:h-44 overflow-hidden bg-[#1e1e1e] ${
                      item.photos.length > 1 ? "grid grid-cols-2" : ""
                    }`}
                  >
                    {item.photos.map((photo, photoIndex) =>
                      photo.src ? (
                        <img
                          key={`${item.to}-${photoIndex}`}
                          src={photo.src}
                          alt=""
                          loading="lazy"
                          className={`h-full w-full object-cover cr-card-img ${photo.position}`}
                        />
                      ) : (
                        <div
                          key={`${item.to}-${photoIndex}`}
                          className="h-full w-full bg-gradient-to-br from-[#2a2a2a] to-[#1a1a1a]"
                        />
                      ),
                    )}
                    {item.photos.length > 1 ? (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#c9a84c]"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col p-7 md:p-8">
                    <span
                      aria-hidden
                      className="mb-4 block h-px w-10 bg-[#c9a84c]"
                    />
                    <h3 className="font-serif text-2xl mb-3 text-[#1a1a1a] group-hover:text-[#c9a84c] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {item.copy}
                    </p>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ServiceAreas />
      <SiteFooter />
    </div>
  );
};

export default Index;
