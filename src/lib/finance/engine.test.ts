import { describe, expect, it } from "vitest";
import {
  amortizedPayment,
  calculatePayment,
  reconcileDisplay,
  toMonthly,
  type PaymentInput,
} from "./engine";
import { DEFAULT_FINANCE_SETTINGS as rules } from "./settings";
import { buydownSchedule, evaluateOffer, resolvePlanningRate } from "./rates";
import type { FinancingOffer } from "./types";

const cents = (n: number) => Math.round(n * 100) / 100;

/** Spec fixture: $600k, 20% down, 6% fixed 30y, 1.10% tax, $1,800/yr insurance, no MI, no other costs. */
function fixture(overrides: Partial<PaymentInput> = {}): PaymentInput {
  return {
    price: 600_000,
    downPayment: 120_000,
    program: "conventional",
    termYears: 30,
    noteRatePercent: 6,
    tax: {
      mode: "itemized",
      adValoremRatePercent: 1.1,
      assessments: { coverage: "none", items: [] },
    },
    insurance: { annualAmount: 1800 },
    dues: { coverage: "none", items: [] },
    rules,
    limits: { year: 2026, conforming: 832_750, fha: 690_000 },
    ...overrides,
  };
}

describe("acceptance fixtures", () => {
  it("computes $2,877.84 P&I and $3,577.84 total", () => {
    const r = calculatePayment(fixture());
    expect(cents(r.monthlyPI)).toBe(2877.84);
    expect(cents(r.monthlyTotal)).toBe(3577.84);
    expect(r.isSubtotal).toBe(false);
    expect(r.lines.find((l) => l.key === "mi")).toBeUndefined();
  });

  it("adds $250/mo HOA and $2,400/yr CFD for $4,027.84", () => {
    const r = calculatePayment(
      fixture({
        tax: {
          mode: "itemized",
          adValoremRatePercent: 1.1,
          assessments: {
            coverage: "listed",
            items: [{ id: "cfd", label: "CFD 2019-1", annualAmount: 2400 }],
          },
        },
        dues: {
          coverage: "listed",
          items: [{ id: "hoa", label: "HOA", amount: 250, frequency: "monthly" }],
        },
      }),
    );
    expect(cents(r.monthlyTotal)).toBe(4027.84);
  });

  it("combined 1.50% rate that explicitly includes the CFD yields the same total without stacking", () => {
    const r = calculatePayment(
      fixture({
        tax: {
          mode: "combined",
          combinedRatePercent: 1.5,
          includedAssessmentIds: ["cfd"],
          coverageConfirmed: true,
          assessments: {
            coverage: "listed",
            items: [{ id: "cfd", label: "CFD 2019-1", annualAmount: 2400 }],
          },
        },
        dues: {
          coverage: "listed",
          items: [{ id: "hoa", label: "HOA", amount: 250, frequency: "monthly" }],
        },
      }),
    );
    expect(cents(r.monthlyTotal)).toBe(4027.84);
    expect(r.lines.some((l) => l.key === "assess:cfd")).toBe(false);
    expect(r.warnings.some((w) => w.code === "combined_coverage_unclear")).toBe(false);
  });

  it("keeps a fixed CFD unchanged when price changes in itemized mode", () => {
    const withCfd = (price: number) =>
      calculatePayment(
        fixture({
          price,
          downPayment: price * 0.2,
          tax: {
            mode: "itemized",
            adValoremRatePercent: 1.1,
            assessments: {
              coverage: "listed",
              items: [{ id: "cfd", label: "CFD", annualAmount: 2400 }],
            },
          },
        }),
      );
    const a = withCfd(600_000).lines.find((l) => l.key === "assess:cfd")!;
    const b = withCfd(750_000).lines.find((l) => l.key === "assess:cfd")!;
    expect(a.monthly).toBe(200);
    expect(b.monthly).toBe(200);
    expect(withCfd(750_000).lines.find((l) => l.key === "tax")!.monthly).toBeCloseTo(687.5, 6);
  });
});

describe("community fixtures", () => {
  const townhome = (hoa: number) =>
    calculatePayment(
      fixture({
        price: 510_000,
        downPayment: 102_000,
        dues: { coverage: "listed", items: [{ id: "hoa", label: "HOA", amount: hoa, frequency: "monthly" }] },
      }),
    );

  it("Ontario ($275) vs Jurupa Valley ($375) townhomes differ by exactly $100", () => {
    expect(cents(townhome(375).monthlyTotal - townhome(275).monthlyTotal)).toBe(100);
  });

  it("missing HOA is a subtotal; confirmed-zero HOA is a full total", () => {
    const missing = calculatePayment(fixture({ dues: { coverage: "unknown", items: [] } }));
    const zero = calculatePayment(fixture({ dues: { coverage: "none", items: [] } }));
    expect(missing.isSubtotal).toBe(true);
    expect(missing.missing.map((l) => l.key)).toContain("hoa");
    expect(zero.isSubtotal).toBe(false);
    expect(cents(missing.monthlyTotal)).toBe(cents(zero.monthlyTotal));
  });

  it("sums multiple associations once each, normalizing billing periods", () => {
    const r = calculatePayment(
      fixture({
        dues: {
          coverage: "listed",
          items: [
            { id: "master", label: "Master", amount: 150, frequency: "monthly" },
            { id: "sub", label: "Sub-association", amount: 300, frequency: "quarterly" },
            { id: "annual", label: "Landscape", amount: 600, frequency: "annual" },
          ],
        },
      }),
    );
    const hoa = r.lines.filter((l) => l.group === "hoa");
    expect(hoa).toHaveLength(3);
    expect(cents(hoa.reduce((s, l) => s + l.monthly, 0))).toBe(150 + 100 + 50);
    expect(cents(r.monthlyTotal)).toBe(cents(3577.84 + 300));
  });

  it("ranged dues use the upper end and flag it", () => {
    const r = calculatePayment(
      fixture({
        dues: {
          coverage: "listed",
          items: [{ id: "hoa", label: "HOA", amount: 280, amountHigh: 400, frequency: "monthly" }],
        },
      }),
    );
    const line = r.lines.find((l) => l.key === "hoa:hoa")!;
    expect(line.monthly).toBe(400);
    expect(line.range).toEqual({ low: 280, high: 400 });
    expect(r.warnings.some((w) => w.code === "range_used")).toBe(true);
  });

  it("listed association with unknown amount is missing, not $0", () => {
    const r = calculatePayment(
      fixture({
        dues: { coverage: "listed", items: [{ id: "hoa", label: "HOA", amount: null, frequency: "monthly" }] },
      }),
    );
    expect(r.isSubtotal).toBe(true);
    expect(r.missing[0].key).toBe("hoa:hoa");
  });

  it("unknown assessment coverage is reported missing in itemized mode", () => {
    const r = calculatePayment(
      fixture({
        tax: { mode: "itemized", adValoremRatePercent: 1.1, assessments: { coverage: "unknown", items: [] } },
      }),
    );
    expect(r.missing.map((l) => l.key)).toContain("assessments");
  });

  it("combined tax with unclear coverage warns and does not drop unlisted assessments", () => {
    const r = calculatePayment(
      fixture({
        tax: {
          mode: "combined",
          combinedRatePercent: 1.5,
          includedAssessmentIds: [],
          coverageConfirmed: false,
          assessments: { coverage: "unknown", items: [] },
        },
      }),
    );
    expect(r.warnings.some((w) => w.code === "combined_coverage_unclear")).toBe(true);
    expect(r.missing.map((l) => l.key)).toContain("assessments");
  });

  it("combined fixed annual amount does not move with price", () => {
    const at = (price: number) =>
      calculatePayment(
        fixture({
          price,
          downPayment: price * 0.2,
          tax: {
            mode: "combined",
            combinedAnnualAmount: 9000,
            includedAssessmentIds: [],
            coverageConfirmed: true,
            assessments: { coverage: "none", items: [] },
          },
        }),
      ).lines.find((l) => l.key === "tax")!.monthly;
    expect(at(600_000)).toBe(750);
    expect(at(900_000)).toBe(750);
  });
});

describe("loan programs", () => {
  it("conventional under 20% down without a PMI quote reports MI missing", () => {
    const r = calculatePayment(fixture({ downPayment: 60_000, pmiAnnualPercent: null }));
    expect(r.missing.map((l) => l.key)).toContain("mi");
    expect(r.isSubtotal).toBe(true);
  });

  it("conventional PMI uses the editable annual rate on the base loan", () => {
    const r = calculatePayment(fixture({ downPayment: 60_000, pmiAnnualPercent: 0.5 }));
    expect(r.lines.find((l) => l.key === "mi")!.monthly).toBeCloseTo((540_000 * 0.005) / 12, 8);
  });

  it("FHA: 1.75% UFMIP financed, 0.55% annual MIP above 95% LTV", () => {
    const r = calculatePayment(fixture({ program: "fha", downPayment: 21_000 }));
    expect(r.baseLoan).toBe(579_000);
    expect(r.upfrontFee).toBeCloseTo(10_132.5, 6);
    expect(r.loanAmount).toBeCloseTo(589_132.5, 6);
    expect(r.miAnnualPercent).toBe(0.55);
    expect(r.lines.find((l) => l.key === "mi")!.monthly).toBeCloseTo((579_000 * 0.0055) / 12, 8);
    expect(cents(r.monthlyPI)).toBe(cents(amortizedPayment(589_132.5, 6, 30)));
  });

  it("FHA: UFMIP paid in cash is not financed", () => {
    const r = calculatePayment(fixture({ program: "fha", downPayment: 21_000, financeUpfrontFee: false }));
    expect(r.loanAmount).toBe(579_000);
    expect(r.cashFee).toBeCloseTo(10_132.5, 6);
  });

  it("FHA: 0.50% at ≤95% LTV, higher tier above the $726,200 threshold, 15-year table", () => {
    expect(calculatePayment(fixture({ program: "fha", downPayment: 60_000 })).miAnnualPercent).toBe(0.5);
    expect(
      calculatePayment(fixture({ program: "fha", price: 800_000, downPayment: 28_000, limits: { year: 2026, fha: 1_249_125 } }))
        .miAnnualPercent,
    ).toBe(0.75);
    expect(calculatePayment(fixture({ program: "fha", downPayment: 21_000, termYears: 15 })).miAnnualPercent).toBe(0.4);
  });

  it("FHA: flags loans above the county limit and below 3.5% down", () => {
    const r = calculatePayment(fixture({ program: "fha", price: 800_000, downPayment: 20_000 }));
    expect(r.warnings.map((w) => w.code)).toEqual(
      expect.arrayContaining(["exceeds_fha_limit", "below_min_down"]),
    );
  });

  it("VA: funding fee tiers, subsequent use, exemption; no monthly MI", () => {
    const first0 = calculatePayment(fixture({ program: "va", downPayment: 0 }));
    expect(first0.upfrontFeePercent).toBe(2.15);
    expect(first0.loanAmount).toBeCloseTo(600_000 * 1.0215, 6);
    expect(first0.lines.find((l) => l.key === "mi")).toBeUndefined();
    expect(calculatePayment(fixture({ program: "va", downPayment: 30_000 })).upfrontFeePercent).toBe(1.5);
    expect(calculatePayment(fixture({ program: "va", downPayment: 60_000 })).upfrontFeePercent).toBe(1.25);
    expect(calculatePayment(fixture({ program: "va", downPayment: 0, vaFirstUse: false })).upfrontFeePercent).toBe(3.3);
    const exempt = calculatePayment(fixture({ program: "va", downPayment: 0, vaExempt: true }));
    expect(exempt.upfrontFee).toBe(0);
    expect(exempt.loanAmount).toBe(600_000);
  });

  it("conventional above the conforming limit is flagged as jumbo", () => {
    const r = calculatePayment(fixture({ price: 1_395_000, downPayment: 279_000 }));
    expect(r.warnings.some((w) => w.code === "exceeds_conforming")).toBe(true);
  });

  it("cash purchase has no loan or P&I but keeps housing costs", () => {
    const r = calculatePayment(fixture({ program: "cash" }));
    expect(r.loanAmount).toBe(0);
    expect(r.monthlyPI).toBe(0);
    expect(cents(r.monthlyTotal)).toBe(700);
  });

  it("zero interest divides the loan evenly", () => {
    const r = calculatePayment(fixture({ noteRatePercent: 0 }));
    expect(r.monthlyPI).toBeCloseTo(480_000 / 360, 8);
  });

  it("invalid input is reported, not silently computed", () => {
    expect(calculatePayment(fixture({ price: 0 })).valid).toBe(false);
    expect(calculatePayment(fixture({ noteRatePercent: Number.NaN })).errors).toContain("rate");
    expect(calculatePayment(fixture({ termYears: 0 })).errors).toContain("term");
  });
});

describe("insurance", () => {
  it("prefers a dollar quote and falls back to a rate", () => {
    expect(calculatePayment(fixture()).lines.find((l) => l.key === "ins")!.monthly).toBe(150);
    expect(
      calculatePayment(fixture({ insurance: { annualRatePercent: 0.5 } })).lines.find((l) => l.key === "ins")!.monthly,
    ).toBe(250);
  });

  it("no insurance figure is missing", () => {
    const r = calculatePayment(fixture({ insurance: {} }));
    expect(r.missing.map((l) => l.key)).toContain("ins");
  });
});

describe("exclusions and display", () => {
  it("excluded lines are labeled as a subtotal", () => {
    const r = calculatePayment(fixture({ exclude: ["insurance"] }));
    expect(r.isSubtotal).toBe(true);
    expect(r.excluded.map((l) => l.key)).toEqual(["ins"]);
    expect(cents(r.monthlyTotal)).toBe(3427.84);
  });

  it("rounded breakdown reconciles to the rounded total", () => {
    const r = calculatePayment(
      fixture({
        price: 429_999,
        downPayment: 85_999.8,
        noteRatePercent: 6.3,
        tax: { mode: "itemized", adValoremRatePercent: 1.1, assessments: { coverage: "none", items: [] } },
        insurance: { annualRatePercent: 0.64 },
      }),
    );
    const d = reconcileDisplay(r);
    expect(d.pi + Object.values(d.lines).reduce((s, v) => s + v, 0)).toBe(d.total);
    expect(d.total).toBe(2753);
    expect(d.pi).toBe(2129);
  });

  it("normalizes billing frequency", () => {
    expect(toMonthly(1200, "annual")).toBe(100);
    expect(toMonthly(600, "semiannual")).toBe(100);
  });
});

describe("rates and offers", () => {
  const today = new Date(2026, 11, 27);

  it("labels a Nov 20 rate as stale on Dec 27", () => {
    const r = resolvePlanningRate(rules, "conventional", 30, today);
    expect(r.ratePercent).toBe(6.3);
    expect(r.stale).toBe(true);
    expect(r.match).toBe("exact");
  });

  it("changing term or program without a matching rate is reported, not silently reused", () => {
    expect(resolvePlanningRate(rules, "conventional", 15, today).match).toBe("term");
    expect(resolvePlanningRate(rules, "fha", 30, today).match).toBe("program");
  });

  const offer: FinancingOffer = {
    id: "o1",
    label: "Builder 2-1 buydown",
    program: "conventional",
    termYears: 30,
    noteRatePercent: 6,
    buydown: "2-1",
    expiresAt: "2027-01-31",
    approvedForDisplay: true,
  };

  it("expired, unapproved and mismatched offers are rejected", () => {
    expect(evaluateOffer(offer, { program: "conventional", termYears: 30, today })).toEqual({ ok: true });
    expect(evaluateOffer({ ...offer, expiresAt: "2026-12-01" }, { program: "conventional", termYears: 30, today })).toEqual({ ok: false, reason: "expired" });
    expect(evaluateOffer({ ...offer, approvedForDisplay: false }, { program: "conventional", termYears: 30, today })).toEqual({ ok: false, reason: "not_approved" });
    expect(evaluateOffer(offer, { program: "fha", termYears: 30, today })).toEqual({ ok: false, reason: "program" });
    expect(evaluateOffer(offer, { program: "conventional", termYears: 15, today })).toEqual({ ok: false, reason: "term" });
  });

  it("2-1 buydown: year 1 at note-2, year 2 at note-1, year 3+ at the note rate", () => {
    const s = buydownSchedule(480_000, 6, 30, "2-1");
    expect(s.map((r) => r.ratePercent)).toEqual([4, 5, 6]);
    expect(cents(s[2].payment)).toBe(2877.84);
    expect(s[0].payment).toBeLessThan(s[1].payment);
    expect(s[2].monthlySubsidy).toBe(0);
    expect(cents(s[0].monthlySubsidy)).toBe(cents(2877.84 - amortizedPayment(480_000, 4, 30)));
  });
});
