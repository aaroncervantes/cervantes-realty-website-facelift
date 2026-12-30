import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NEW_HOMES } from "@/data/newHomes";
import { MARKETS } from "@/data/markets";
import { amortizedPayment, calculatePayment, reconcileDisplay } from "./engine";
import { formatRatePercent } from "./rates";
import {
  defaultFinancing,
  defaultScenario,
  resolvePayment,
  type FinanceSubject,
} from "./resolve";
import { DEFAULT_FINANCE_SETTINGS as settings } from "./settings";
import { listingSubject, showcaseSubject } from "./subjects";
import { FALLBACK_LISTINGS } from "@/data/listings";

const today = new Date(2026, 11, 28);

function home(price: number, county: FinanceSubject["county"] = "riverside"): FinanceSubject {
  return {
    ref: "example",
    kind: "example",
    title: "Example",
    price,
    priceKind: "generic",
    financials: { version: 1 },
    county,
    propertyType: "single_family",
  };
}

function financed(price: number, downPercent: number, program: "conventional" | "fha" | "va" = "conventional") {
  const subject = home(price);
  return resolvePayment(
    subject,
    { ...defaultScenario(subject, settings, today), program, downMode: "percent", downValue: downPercent, financingChosen: true },
    settings,
    today,
  );
}

describe("spec price thresholds", () => {
  it.each([
    [699_999, "fha", 3.5],
    [700_000, "fha", 3.5],
    [700_001, "conventional", 5],
    [800_000, "conventional", 5],
    [1_395_000, "conventional", 5],
  ] as const)("%s defaults to %s at %s%%", (price, program, down) => {
    const d = defaultFinancing(home(price), price, settings, today);
    expect(d).toEqual({ program, downPercent: down });
  });

  it("South Corona at $800,000 is conventional 5% with PMI", () => {
    const subject = showcaseSubject({ ...NEW_HOMES.find((h) => h.slug === "south-corona-homes")!, fromPrice: 800_000 });
    const scenario = defaultScenario(subject, settings, today);
    const r = resolvePayment(subject, scenario, settings, today);
    expect(scenario.program).toBe("conventional");
    expect(scenario.downValue).toBe(5);
    expect(r.result.lines.find((l) => l.key === "mi")?.monthly).toBeGreaterThan(0);
  });

  it("San Bernardino at $1,395,000 flags jumbo and does not treat 5% as sufficient", () => {
    const subject = showcaseSubject(NEW_HOMES.find((h) => h.slug === "verdemont-estates")!);
    const scenario = defaultScenario(subject, settings, today);
    const r = resolvePayment(subject, scenario, settings, today);
    expect(subject.price).toBe(1_395_000);
    expect(scenario.program).toBe("conventional");
    expect(scenario.downValue).toBe(5);
    expect(r.result.warnings.map((w) => w.code)).toEqual(expect.arrayContaining(["exceeds_conforming", "jumbo_down_low"]));
  });

  it("does not default to FHA when the county FHA limit cannot cover the loan", () => {
    const price = 700_000;
    const d = defaultFinancing(home(price, "riverside"), price, {
      ...settings,
      loanLimits: settings.loanLimits.map((y) => ({ ...y, fha: { ...y.fha, riverside: 600_000 } })),
    }, today);
    expect(d.program).toBe("conventional");
  });
});

describe("spec down payments and mortgage insurance", () => {
  const downs = [0, 3, 3.5, 5, 10, 15, 19.5, 20, 20.5, 25, 50];

  it.each(downs)("conventional PMI is charged below 20%% and is $0 at %s%% when that is 20 or more", (down) => {
    const r = financed(600_000, down, "conventional");
    const mi = r.result.lines.find((l) => l.key === "mi");
    if (down < 20) {
      expect(mi?.monthly).toBeGreaterThan(0);
      expect(r.result.miAnnualPercent).toBeGreaterThan(0);
    } else {
      expect(mi).toBeUndefined();
      expect(r.result.miAnnualPercent).toBe(0);
    }
  });

  it("FHA MIP stays on at 20% down and lasts 11 years only at or below 90% LTV", () => {
    const low = financed(600_000, 3.5, "fha");
    const high = financed(600_000, 20, "fha");
    expect(low.result.lines.find((l) => l.key === "mi")!.monthly).toBeGreaterThan(0);
    expect(low.result.mipDuration).toBe("mortgage_term");
    expect(high.result.lines.find((l) => l.key === "mi")!.monthly).toBeGreaterThan(0);
    expect(high.result.mipDuration).toBe("eleven_years");
  });

  it("VA never charges monthly mortgage insurance", () => {
    for (const down of downs) {
      const r = financed(600_000, down, "va");
      expect(r.result.lines.find((l) => l.key === "mi")).toBeUndefined();
      expect(r.result.miAnnualPercent).toBe(0);
    }
  });

  it("marks PMI pending and leaves it out of the total when no rate is supported", () => {
    const bare = {
      ...settings,
      conventional: { ...settings.conventional, pmiTable: [], pmiAnnualPercent: null },
    };
    const subject = home(600_000);
    const r = resolvePayment(
      subject,
      { ...defaultScenario(subject, bare, today), program: "conventional", downValue: 5, financingChosen: true },
      bare,
      today,
    );
    expect(r.result.missing.map((l) => l.key)).toContain("mi");
    expect(r.result.isSubtotal).toBe(true);
    const included = r.result.lines.filter((l) => !l.missing && !l.excluded).reduce((s, l) => s + l.monthly, 0);
    expect(r.result.monthlyTotal).toBeCloseTo(r.result.monthlyPI + included, 6);
  });
});

describe("spec carrying costs", () => {
  it("+$100 HOA adds $100 and $2,400 annual Mello-Roos adds $200", () => {
    const base = home(600_000);
    const withHoa: FinanceSubject = {
      ...base,
      financials: {
        version: 1,
        hoa: { coverage: "listed", items: [{ id: "h", label: "HOA", kind: "hoa", amount: 100, frequency: "monthly", status: "verified", source: "test" }] },
        assessments: { coverage: "none", items: [] },
      },
    };
    const zero: FinanceSubject = {
      ...base,
      financials: { version: 1, hoa: { coverage: "none", items: [] }, assessments: { coverage: "none", items: [] } },
    };
    const a = resolvePayment(zero, defaultScenario(zero, settings, today), settings, today).result.monthlyTotal;
    const b = resolvePayment(withHoa, defaultScenario(withHoa, settings, today), settings, today).result.monthlyTotal;
    expect(Math.round((b - a) * 100) / 100).toBe(100);

    const cfd: FinanceSubject = {
      ...withHoa,
      financials: {
        ...withHoa.financials,
        assessments: {
          coverage: "listed",
          items: [{ id: "c", label: "Mello-Roos", kind: "mello_roos", annualAmount: 2400, status: "verified", source: "test" }],
        },
      },
    };
    const c = resolvePayment(cfd, defaultScenario(cfd, settings, today), settings, today);
    expect(c.result.lines.find((l) => l.key === "assess:c")!.monthly).toBe(200);
    expect(Math.round((c.result.monthlyTotal - b) * 100) / 100).toBe(200);

    const pricedUp = resolvePayment(cfd, { ...defaultScenario(cfd, settings, today), edits: { price: 700_000 } }, settings, today);
    expect(pricedUp.result.lines.find((l) => l.key === "assess:c")!.monthly).toBe(200);
  });

  it("a combined tax rate does not add Mello-Roos again", () => {
    const subject: FinanceSubject = {
      ...home(600_000),
      financials: {
        version: 1,
        hoa: { coverage: "none", items: [] },
        assessments: {
          coverage: "listed",
          items: [{ id: "c", label: "Mello-Roos", kind: "mello_roos", annualAmount: 2400, status: "verified", source: "test" }],
        },
        tax: {
          mode: "combined",
          combinedRatePercent: { value: 1.5, status: "verified", source: "test" },
          combinedIncludes: ["c"],
          combinedCoverageConfirmed: true,
        },
      },
    };
    const r = resolvePayment(subject, defaultScenario(subject, settings, today), settings, today);
    expect(r.result.lines.find((l) => l.key === "assess:c")).toBeUndefined();
    expect(r.result.lines.find((l) => l.key === "tax")!.monthly).toBeCloseTo((600_000 * 0.015) / 12, 6);
  });

  it("unknown HOA is pending, never a confirmed zero", () => {
    const r = resolvePayment(home(600_000), defaultScenario(home(600_000), settings, today), settings, today);
    expect(r.result.missing.map((l) => l.key)).toContain("hoa");
    expect(r.result.isSubtotal).toBe(true);
  });
});

describe("spec rates, incentives and amortization", () => {
  it("keeps three decimal rates", () => {
    expect(formatRatePercent(6.125)).toBe("6.125");
    expect(formatRatePercent(6.3)).toBe("6.30");
    const subject = home(600_000);
    const r = resolvePayment(subject, { ...defaultScenario(subject, settings, today), rateOverride: 6.125 }, settings, today);
    expect(r.rate.used).toBe(6.125);
    expect(r.input.noteRatePercent).toBe(6.125);
  });

  it("hides an expired incentive and shows a 3-2-1 schedule year by year", () => {
    const subject: FinanceSubject = {
      ...home(600_000),
      financials: {
        version: 1,
        offers: [
          { id: "old", label: "old", program: "any", termYears: 30, noteRatePercent: 4.99, buydown: "none", expiresAt: "2026-01-01", approvedForDisplay: true },
          { id: "bd", label: "3-2-1", program: "conventional", termYears: 30, noteRatePercent: 6.5, buydown: "3-2-1", expiresAt: "2027-06-01", approvedForDisplay: true },
        ],
      },
    };
    const r = resolvePayment(
      subject,
      { ...defaultScenario(subject, settings, today), program: "conventional", downValue: 20, offerId: "bd", financingChosen: true },
      settings,
      today,
    );
    expect(r.offers.map((o) => o.offer.id)).toEqual(["bd"]);
    expect(r.activeOffer!.schedule.map((row) => row.label)).toEqual(["year1", "year2", "year3", "year4plus"]);
    expect(r.activeOffer!.schedule.map((row) => row.ratePercent)).toEqual([3.5, 4.5, 5.5, 6.5]);
  });

  it("matches an independent amortization of $480,000 at 6.125% for 30 years", () => {
    const principal = 480_000;
    const annual = 6.125;
    const n = 360;
    const monthlyRate = annual / 100 / 12;
    const factor = (1 + monthlyRate) ** n;
    const independent = (principal * monthlyRate * factor) / (factor - 1);
    expect(amortizedPayment(principal, annual, 30)).toBeCloseTo(independent, 8);
    const payment = calculatePayment({
      price: 600_000,
      downPayment: 120_000,
      program: "conventional",
      termYears: 30,
      noteRatePercent: 6.125,
      tax: { mode: "itemized", adValoremRatePercent: 1.1, assessments: { coverage: "none", items: [] } },
      insurance: { annualAmount: 1800 },
      dues: { coverage: "none", items: [] },
      rules: settings,
      limits: { year: 2026, conforming: 832_750, fha: 690_000 },
    });
    expect(payment.monthlyPI).toBeCloseTo(independent, 8);
  });
});

describe("spec coverage", () => {
  it("resolves all seven new-construction communities and a resale listing through the same engine", () => {
    expect(NEW_HOMES).toHaveLength(7);
    for (const h of NEW_HOMES) {
      const subject = showcaseSubject(h);
      const scenario = defaultScenario(subject, settings, today);
      const detail = resolvePayment(subject, scenario, settings, today);
      const card = resolvePayment(subject, defaultScenario(subject, settings, today), settings, today);
      expect(reconcileDisplay(detail.result).total).toBe(reconcileDisplay(card.result).total);
      expect(detail.result.monthlyTotal).toBeGreaterThan(0);
    }
    const listing = listingSubject(FALLBACK_LISTINGS.find((l) => l.id === 5) ?? FALLBACK_LISTINGS[0]);
    const resale = resolvePayment(listing, defaultScenario(listing, settings, today), settings, today);
    expect(resale.result.monthlyTotal).toBeGreaterThan(resale.result.monthlyPI);
  });

  it("market and city pages call the shared estimator, and there are 135 service areas", () => {
    const market = readFileSync("src/pages/MarketDetail.tsx", "utf8");
    const city = readFileSync("src/pages/ServiceAreaCity.tsx", "utf8");
    const rent = readFileSync("src/pages/RentVsBuy.tsx", "utf8");
    expect(market).toContain("ExampleEstimator");
    expect(city).toContain("ExampleEstimator");
    expect(rent).toContain("useHousingEstimate");
    expect(MARKETS.length).toBeGreaterThan(0);
    const areas = JSON.parse(readFileSync("public/data/service-area.json", "utf8")) as { features: unknown[] };
    expect(areas.features).toHaveLength(135);
  });

  it("English and Spanish headlines stay distinct and complete", async () => {
    const { financeCopy } = await import("./copy");
    expect(financeCopy("en").housingCost.toLowerCase()).toContain("housing cost");
    expect(financeCopy("en").subtotal.toLowerCase()).toContain("subtotal");
    expect(financeCopy("es").housingCost.toLowerCase()).toContain("vivienda");
    expect(financeCopy("es").ctaBreakdown.length).toBeGreaterThan(10);
    expect(financeCopy("es").reset.toLowerCase()).toContain("propiedad");
  });
});
