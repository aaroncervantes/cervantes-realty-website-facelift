/** Site-wide copy/config — swap when Aaron confirms real values. */

export const REPLY_HOURS = 2;

/** California DRE salesperson license for Aaron Matthew Loza Cervantes. */
export const DRE_NUMBER = "02253873";
export const AGENT_EMAIL = "aaron@cervantesre.com";

/** Leave blank until Aaron confirms — Contact hides the link when empty. */
export const CALENDLY_URL = ""; // paste real Calendly URL when ready

/** SoCal’s New Homes Instagram (footer link). */
export const SNH_INSTAGRAM = "https://www.instagram.com/socalsnewhomes/";

/** Default social / OG image — brand mark on owned CDN (not vibe seed host). */
export const SITE_OG_IMAGE =
  "https://assets.cdn.filesafe.space/yvIB8uaPt79VRC8MA1HI/media/69e6c389571cca8e954ff6a8.png";

/** Homepage dual-door images — distinct assets so brands don’t look identical. */
/** Pre-#49 homepage hero: luxury interior plane used through PR #48. */
export const HERO_IMAGE =
  "https://vibe.filesafe.space/1781750305487395093/assets/974bb84d-ee43-4e07-9a17-3177229773d8.png";
export const ENCLOSED_DOOR_IMAGE =
  "https://vibe.filesafe.space/1781750305487395093/attachments/30397204-2352-42bc-a0ce-1d14274c5ef3.webp";
/** Dual-door SNH panel — blank until CMS has a hero; Index falls back gracefully. */
export const SNH_DOOR_IMAGE = "";
/** Closed Long Beach listing photo already shown on the homepage inventory row. */
export const SOLD_HOME_IMAGE =
  "https://vibe.filesafe.space/1781750305487395093/attachments/293f82cb-43f7-4ff0-80f5-d18cdf464dab.png";

/**
 * Live SoCal’s New Homes questionnaire (custom domain on Railway).
 * Cannot be iframed (X-Frame-Options: SAMEORIGIN) — open in a new tab.
 * Hard-refresh the Railway URL if an old funnel still caches.
 *
 * Public short links (use these in bios / ads — never the raw Railway host):
 * - https://cervantesre.com/start  → questionnaire with source=ig
 * - Brand domain https://socalsnewhomes.com is the questionnaire host
 */
export const SNH_QUESTIONNAIRE_URL =
  "https://socalsnewhomes.com/";

/** Header Buy → SoCal’s New Homes, tagged as a cervantesre.com referral. */
export const SNH_HEADER_BUY_URL = `${SNH_QUESTIONNAIRE_URL}?utm_source=cervantesre&utm_medium=referral&utm_content=header_buy`;

/** Clean bio / ad entry on this site. */
export const SNH_START_PATH = "/start";

export type SnhSource =
  | "new-homes"
  | "compare"
  | "ig"
  | "home"
  | "listing";

export function snhQuestionnaire(source?: SnhSource): string {
  if (!source) return SNH_QUESTIONNAIRE_URL;
  const join = SNH_QUESTIONNAIRE_URL.includes("?") ? "&" : "?";
  return `${SNH_QUESTIONNAIRE_URL}${join}source=${encodeURIComponent(source)}`;
}

export const LICENSE_LINE = `Aaron Cervantes · DRE #${DRE_NUMBER} · ROA California Inc. · Equal Housing Opportunity`;

/** MLS IDs independently verified as Aaron’s own listings. */
const VERIFIED_AGENT_LISTINGS = new Set(["CV26183674"]);

export function isVerifiedAgentListing(mlsId: string | null | undefined): boolean {
  return VERIFIED_AGENT_LISTINGS.has((mlsId ?? "").trim().toUpperCase());
}

/** Do not render the former site default from existing listing records. */
export function publicListingPhone(phone: string | null | undefined): string {
  const value = phone ?? "";
  const digits = value.replace(/\D/g, "");
  return digits === "6618394931" || digits === "16618394931" ? "" : value;
}

export const MORTGAGE_RATE_UPDATED = "Nov 20, 2026";

export function agentEmailLink(subject: string, body: string): string {
  return `mailto:${AGENT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
