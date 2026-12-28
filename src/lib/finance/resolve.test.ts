import { describe, expect, it } from "vitest";
import { reconcileDisplay } from "./engine";
import { normalizeFinancials } from "./normalize";
import {
  defaultScenario,
  inferCounty,
  resolvePayment,
  type FinanceSubject,
  type Scenario,
} from "./resolve";
import { dollarsInText, reviewSettings, reviewSubject } from "./review";
import { decodeScenario, encodeScenario, mergeScenario, shouldPersistScenarioUrl } from "./scenarioUrl";
import { DEFAULT_FINANCE_SETTINGS as settings } from "./settings";
import { parseSubjectRef } from "./subjects";

const today = new Date(2026, 11, 27);

function showcase(slug: string, price: number, financials = {}): FinanceSubject {
  return {
    ref: `showcase:${slug}`,
    kind: "showcase",
    title: slug,
    price,
    priceKind: "example",
    financials: normalizeFinancials(financials),
    county: "riverside",
    propertyType: "single_family",
  };
}

const atsina: FinanceSubject = {
  ref: "listing:5",
  kind: "listing",
  title: "12858 Atsina Rd",
  location: "Phelan, CA 92371",
  price: 429_999,
  priceKind: "list",
  financials: { version: 1 },
  county: "san_bernardino",
  propertyType: "single_family",
};

describe("resolver", () => {
  it("Atsina Rd card and detail use the same housing estimate, flagged as a subtotal", () => {
    const scenario = defaultScenario(atsina, settings, today);
    const r = resolvePayment(atsina, scenario, settings, today);
    const again = resolvePayment(atsina, defaultScenario(atsina, settings, today), settings, today);
    expect(scenario.program).toBe("fha");
    expect(scenario.downValue).toBe(3.5);
    expect(reconcileDisplay(r.result).total).toBe(reconcileDisplay(again.result).total);
    expect(r.result.monthlyPI).toBeGreaterThan(2129);
    expect(r.result.isSubtotal).toBe(true);
    expect(r.result.missing.map((l) => l.key).sort()).toEqual(["assessments", "hoa"]);
    expect(r.meta.tax.status).toBe("benchmark");
    expect(r.meta.ins.status).toBe("benchmark");
    expect(r.rate.stale).toBe(true);
  });

  it("defaults a $525,000 showcase to FHA at 3.5% down", () => {
    const s = defaultScenario(showcase("gated-north-fontana-townhomes", 525_000), settings, today);
    expect(s.program).toBe("fha");
    expect(s.downValue).toBe(3.5);
  });

  it("Corona HOA edit by $90 changes the total by exactly $90", () => {
    const corona = showcase("south-corona-homes", 800_000);
    const base: Scenario = { ...defaultScenario(corona, settings, today), edits: { hoaMonthly: 200 } };
    const a = resolvePayment(corona, base, settings, today).result.monthlyTotal;
    const b = resolvePayment(corona, { ...base, edits: { hoaMonthly: 290 } }, settings, today).result.monthlyTotal;
    expect(Math.round((b - a) * 100) / 100).toBe(90);
  });

  it("buyer HOA edit is labeled buyer_edited and removes the missing flag", () => {
    const corona = showcase("south-corona-homes", 800_000);
    const r = resolvePayment(corona, { ...defaultScenario(corona, settings, today), edits: { hoaMonthly: 200 } }, settings, today);
    expect(r.meta["hoa:buyer"].status).toBe("buyer_edited");
    expect(r.result.missing.map((l) => l.key)).not.toContain("hoa");
  });

  it("both Jurupa Valley pages resolve independently from their own records", () => {
    const townhomes = showcase("jurupa-valley-townhomes", 510_000, {
      hoa: { coverage: "listed", items: [{ id: "h", label: "HOA", amount: 375, frequency: "monthly", status: "verified", source: "HOA budget 2026" }] },
    });
    const homes = showcase("jurupa-valley-new-homes", 400_000);
    const a = resolvePayment(townhomes, defaultScenario(townhomes, settings, today), settings, today);
    const b = resolvePayment(homes, defaultScenario(homes, settings, today), settings, today);
    expect(a.result.lines.find((l) => l.key === "hoa:h")!.monthly).toBe(375);
    expect(b.result.missing.map((l) => l.key)).toContain("hoa");
    expect(b.price).toBe(400_000);
  });

  it("townhomes without an insurance quote exclude insurance (HO-6 needed) instead of using a detached benchmark", () => {
    const th: FinanceSubject = { ...showcase("ontario-area-townhomes", 510_000), propertyType: "townhome" };
    const r = resolvePayment(th, defaultScenario(th, settings, today), settings, today);
    expect(r.result.missing.map((l) => l.key)).toContain("ins");
    expect(r.meta.ins.basis).toEqual({ kind: "ho6_needed" });
  });

  it("plan selection loads that plan's price and costs together, lot premium included once", () => {
    const s = showcase("south-corona-homes", 800_000, {
      hoa: { coverage: "listed", items: [{ id: "c", label: "Community HOA", amount: 200, frequency: "monthly", status: "verified", source: "x" }] },
      plans: [
        { id: "p1", name: "Plan 1", kind: "plan", price: { value: 812_000, status: "verified", source: "price sheet" }, lotPremium: 10_000 },
        {
          id: "p2",
          name: "Plan 2",
          kind: "plan",
          price: { value: 860_000, status: "verified", source: "price sheet" },
          hoa: { coverage: "listed", items: [{ id: "p2h", label: "HOA", amount: 240, frequency: "monthly", status: "verified", source: "x" }] },
        },
      ],
    });
    const p1 = resolvePayment(s, { ...defaultScenario(s, settings, today), planId: "p1" }, settings, today);
    expect(p1.price).toBe(822_000);
    expect(p1.result.lines.find((l) => l.key === "hoa:c")!.monthly).toBe(200);
    const p2 = resolvePayment(s, { ...defaultScenario(s, settings, today), planId: "p2" }, settings, today);
    expect(p2.price).toBe(860_000);
    expect(p2.result.lines.some((l) => l.key === "hoa:c")).toBe(false);
    expect(p2.result.lines.find((l) => l.key === "hoa:p2h")!.monthly).toBe(240);
  });

  it("community dues marked plan-specific are not inherited by a plan", () => {
    const s = showcase("x", 600_000, {
      hoa: { coverage: "listed", items: [{ id: "c", label: "HOA", amount: 200, frequency: "monthly", status: "verified", source: "x" }] },
      hoaAppliesToAllPlans: false,
      plans: [{ id: "p1", name: "Plan 1", kind: "plan", price: { value: 610_000, status: "verified", source: "x" } }],
    });
    const r = resolvePayment(s, { ...defaultScenario(s, settings, today), planId: "p1" }, settings, today);
    expect(r.result.missing.map((l) => l.key)).toContain("hoa");
  });

  it("an applied builder offer shows its note rate alongside the standard payment; expired offers disappear", () => {
    const f = {
      offers: [
        { id: "bd", label: "2-1", program: "conventional", termYears: 30, noteRatePercent: 5.5, buydown: "2-1", expiresAt: "2027-02-01", approvedForDisplay: true },
        { id: "old", label: "old", program: "conventional", termYears: 30, noteRatePercent: 3.99, buydown: "none", expiresAt: "2026-11-01", approvedForDisplay: true },
      ],
    };
    const s = showcase("x", 600_000, f);
    const r = resolvePayment(s, { ...defaultScenario(s, settings, today), program: "conventional", downValue: 20, offerId: "bd" }, settings, today);
    expect(r.offers.map((o) => o.offer.id)).toEqual(["bd"]);
    expect(r.rate.used).toBe(5.5);
    expect(r.standard!.monthlyPI).toBeGreaterThan(r.result.monthlyPI);
    const changedTerm = resolvePayment(s, { ...defaultScenario(s, settings, today), program: "conventional", downValue: 20, offerId: "bd", termYears: 15 }, settings, today);
    expect(changedTerm.activeOffer).toBeNull();
    expect(changedTerm.rate.match).toBe("term");
  });

  it("verified facts past expiry are shown as estimates", () => {
    const s = showcase("x", 600_000, {
      hoa: { coverage: "listed", items: [{ id: "h", label: "HOA", amount: 300, frequency: "monthly", status: "verified", source: "x", expiresAt: "2026-06-30" }] },
    });
    expect(resolvePayment(s, defaultScenario(s, settings, today), settings, today).meta["hoa:h"].status).toBe("estimated");
  });
});

describe("scenario URL", () => {
  it("round-trips home, plan, loan assumptions, edits and exclusions — including encoded slugs", () => {
    const s: Scenario = {
      ...defaultScenario(null),
      program: "fha",
      downValue: 5,
      termYears: 15,
      rateOverride: 6.125,
      planId: "p1",
      edits: { hoaMonthly: 290, price: 810_000 },
      exclude: ["insurance"],
    };
    const qs = encodeScenario("showcase:San Bernardino-ADU Homes", s).toString();
    const d = decodeScenario(new URLSearchParams(qs));
    expect(d.ref).toBe("showcase:San Bernardino-ADU Homes");
    const back = mergeScenario(defaultScenario(null), d.partial);
    expect(back).toEqual({ ...s, financingChosen: true });
    expect(parseSubjectRef(d.ref)).toEqual({ kind: "showcase", slug: "San Bernardino-ADU Homes" });
  });

  it("keeps a property calculator URL even when the scenario is still the default", () => {
    expect(shouldPersistScenarioUrl("showcase", true)).toBe(true);
    expect(shouldPersistScenarioUrl("listing", true)).toBe(true);
    expect(shouldPersistScenarioUrl("example", true)).toBe(false);
    expect(shouldPersistScenarioUrl("example", false)).toBe(true);
    const southCorona = encodeScenario("showcase:south-corona-homes", {
      ...defaultScenario(null),
      program: "conventional",
      downValue: 5,
    });
    expect(decodeScenario(southCorona).ref).toBe("showcase:south-corona-homes");
  });

  it("rejects out-of-range and unversioned values", () => {
    expect(decodeScenario(new URLSearchParams("home=listing:5&dp=20")).hasScenario).toBe(false);
    const d = decodeScenario(new URLSearchParams("v=1&dp=150&term=7&rate=99&e_hoa=-5&prog=jumbo&x=pi,hoa"));
    expect(d.partial).toEqual({ exclude: ["hoa"] });
  });
});

describe("normalize + review", () => {
  it("drops malformed values instead of inventing numbers", () => {
    const f = normalizeFinancials({
      hoa: { coverage: "listed", items: [{ label: "HOA", amount: "abc", status: "verified" }] },
      tax: { adValoremRatePercent: { value: "1.2", status: "verified" } },
      junk: true,
    });
    expect(f.hoa!.items[0].amount).toBeNull();
    expect(f.tax!.adValoremRatePercent!.value).toBe(1.2);
    expect((f as unknown as Record<string, unknown>).junk).toBeUndefined();
    expect(normalizeFinancials(null)).toEqual({ version: 1 });
  });

  it("flags missing, unverified and conflicting values per record", () => {
    const corona = showcase("south-corona-homes", 800_000, {
      hoa: { coverage: "listed", items: [{ id: "h", label: "HOA", amount: 290, frequency: "monthly", status: "estimated" }] },
    });
    const flags = reviewSubject(corona, today, { hoa: "~$200 a month" });
    expect(flags.some((f) => f.severity === "conflict" && f.field.startsWith("HOA"))).toBe(true);
    expect(flags.some((f) => f.severity === "missing" && f.field.startsWith("Mello"))).toBe(true);
    expect(reviewSettings(settings, today).some((f) => f.severity === "stale" && f.field === "Planning rate")).toBe(true);
  });

  it("reads dollar figures from snapshot text", () => {
    expect(dollarsInText("Typically ~$280–$400+/mo — confirm current")).toEqual([280, 400]);
    expect(dollarsInText("~$1,000+/yr")).toEqual([1000]);
  });

  it("infers county only for loan limits", () => {
    expect(inferCounty("Phelan, CA 92371")).toBe("san_bernardino");
    expect(inferCounty("South Corona / Temescal Valley Area")).toBe("riverside");
    expect(inferCounty("Long Beach, CA 90806")).toBe("los_angeles");
  });
});
