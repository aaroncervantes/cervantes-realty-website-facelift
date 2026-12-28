import type { Listing } from "@/data/listings";
import type { NewHome } from "@/data/newHomes";
import { inferCounty, inferPropertyType, type FinanceSubject } from "./resolve";
import type { County } from "./types";

function priceOf(input: string | number | undefined | null): number | null {
  if (typeof input === "number") return Number.isFinite(input) && input > 0 ? input : null;
  if (!input) return null;
  const n = Number(String(input).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function listingSubject(l: Listing): FinanceSubject {
  const f = l.financials ?? { version: 1 };
  return {
    ref: `listing:${l.id}`,
    kind: "listing",
    title: l.address,
    location: l.cityStateZip,
    price: priceOf(l.price),
    priceKind: "list",
    financials: f,
    county: f.county ?? inferCounty(l.cityStateZip || l.overview?.location),
    propertyType:
      f.propertyType ?? inferPropertyType(`${l.type} ${l.overview?.propertyType ?? ""}`),
  };
}

export function showcaseSubject(h: NewHome): FinanceSubject {
  const f = h.financials ?? { version: 1 };
  return {
    ref: `showcase:${h.slug}`,
    kind: "showcase",
    title: h.title,
    location: h.area,
    price: priceOf(h.fromPrice),
    priceKind: "example",
    priceHigh: priceOf(h.priceHigh ?? null),
    financials: f,
    county: f.county ?? inferCounty(`${h.area} ${h.title}`),
    propertyType: f.propertyType ?? inferPropertyType(h.style),
  };
}

/** Generic, clearly-labeled example (calculator, market and city pages). */
export function exampleSubject(
  price: number,
  opts: { title?: string; location?: string; county?: County } = {},
): FinanceSubject {
  return {
    ref: "example",
    kind: "example",
    title: opts.title ?? "",
    location: opts.location,
    price: price > 0 ? price : null,
    priceKind: "generic",
    financials: { version: 1 },
    county: opts.county ?? inferCounty(opts.location),
  };
}

export function parseSubjectRef(
  ref: string | null | undefined,
): { kind: "listing"; id: string } | { kind: "showcase"; slug: string } | null {
  if (!ref) return null;
  const m = /^(listing|showcase):(.{1,120})$/.exec(ref);
  if (!m) return null;
  if (m[1] === "listing") return /^\d{1,9}$/.test(m[2]) ? { kind: "listing", id: m[2] } : null;
  return { kind: "showcase", slug: m[2] };
}
