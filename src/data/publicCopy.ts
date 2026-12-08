import type { Lang } from "@/lib/i18n";
import type { NewHome } from "@/data/newHomes";
import { getNewHome } from "@/data/newHomes";
import type { Market } from "@/data/markets";
import type { TeamMember } from "@/data/team";
import type { Story } from "@/data/stories";
import {
  MARKETS_ES,
  NEW_HOMES_ES,
  PROOF_QUOTES_ES,
  STORY_ES,
  TEAM_ES,
} from "@/data/publicCopy.es";

function overlayIfSeeded<T extends string | undefined>(
  current: T,
  seeded: T | undefined,
  translated: T | undefined,
): T {
  if (!translated) return current;
  if (!seeded) return translated;
  if (!current || current === seeded) return translated;
  return current;
}

/** Prefer Spanish seed overlay when the live value still matches English seed (or is seed-only). */
export function localizeNewHome(home: NewHome, lang: Lang): NewHome {
  if (lang !== "es") return home;
  const seed = getNewHome(home.slug);
  const es = (seed && NEW_HOMES_ES[seed.id]) || NEW_HOMES_ES[home.id];
  if (!es) return home;

  return {
    ...home,
    title: overlayIfSeeded(home.title, seed?.title, es.title) ?? home.title,
    area: overlayIfSeeded(home.area, seed?.area, es.area) ?? home.area,
    priceLabel:
      overlayIfSeeded(home.priceLabel, seed?.priceLabel, es.priceLabel) ??
      home.priceLabel,
    style: overlayIfSeeded(home.style, seed?.style, es.style) ?? home.style,
    blurb: overlayIfSeeded(home.blurb, seed?.blurb, es.blurb) ?? home.blurb,
    whyBuyers:
      overlayIfSeeded(home.whyBuyers, seed?.whyBuyers, es.whyBuyers) ??
      home.whyBuyers,
    hoa: overlayIfSeeded(home.hoa, seed?.hoa, es.hoa) ?? home.hoa,
    specialAssessments:
      overlayIfSeeded(
        home.specialAssessments,
        seed?.specialAssessments,
        es.specialAssessments,
      ) ?? home.specialAssessments,
    incentives:
      overlayIfSeeded(home.incentives, seed?.incentives, es.incentives) ??
      home.incentives,
    compareToResale: (es.compareToResale &&
    (!seed ||
      home.compareToResale.every((line, i) => line === seed.compareToResale[i])))
      ? es.compareToResale
      : home.compareToResale,
  };
}

export function localizeMarket(market: Market, lang: Lang): Market {
  if (lang !== "es") return market;
  const es = MARKETS_ES[market.slug];
  if (!es) return market;
  return {
    ...market,
    median: es.median ?? market.median,
    vibe: es.vibe ?? market.vibe,
    bullets: es.bullets ?? market.bullets,
    localPerspective: es.localPerspective ?? market.localPerspective,
    reviewedDate: es.reviewedDate ?? market.reviewedDate,
  };
}

export function localizeTeamMember(
  member: TeamMember,
  lang: Lang,
): TeamMember {
  if (lang !== "es") return member;
  const es = TEAM_ES[member.name];
  if (!es) return member;
  return {
    ...member,
    role: es.role ?? member.role,
    bio: es.bio ?? member.bio,
  };
}

export function localizeStory(story: Story, lang: Lang): Story {
  if (lang !== "es") return story;
  const es = STORY_ES[story.slug];
  if (!es) return story;
  return {
    ...story,
    title: es.title ?? story.title,
    subtitle: es.subtitle ?? story.subtitle,
    result: es.result ?? story.result,
    body: es.body ?? story.body,
  };
}

export function proofQuotes(
  lang: Lang,
  english: { text: string; author: string }[],
): { text: string; author: string }[] {
  if (lang !== "es") return english;
  return PROOF_QUOTES_ES.length === english.length
    ? PROOF_QUOTES_ES
    : english;
}
