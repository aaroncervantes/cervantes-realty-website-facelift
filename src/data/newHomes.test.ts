import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultScenario, resolvePayment } from "@/lib/finance/resolve";
import { DEFAULT_FINANCE_SETTINGS as settings } from "@/lib/finance/settings";
import { showcaseSubject } from "@/lib/finance/subjects";
import { NEW_HOMES, getNewHome } from "./newHomes";
import { localizeNewHome } from "./publicCopy";

const aeris = getNewHome("aeris-at-fontana")!;

describe("Aeris at Fontana", () => {
  it("is separate from the existing Fontana townhomes and is on the homepage's top three", () => {
    expect(getNewHome("gated-north-fontana-townhomes")?.title).toBe("Gated New Townhomes");
    expect(new Set(NEW_HOMES.map((h) => h.slug)).size).toBe(NEW_HOMES.length);
    expect(new Set(NEW_HOMES.map((h) => h.id)).size).toBe(NEW_HOMES.length);
    expect(NEW_HOMES.slice(0, 3)).toContain(aeris);
  });

  it("uses the site defaults, no HOA, and the city CFD at its annual rate", () => {
    const today = new Date(2026, 11, 30);
    const subject = showcaseSubject(aeris);
    const scenario = defaultScenario(subject, settings, today);
    const r = resolvePayment(subject, scenario, settings, today);
    expect(subject.county).toBe("san_bernardino");
    expect(scenario).toMatchObject({ program: "conventional", downValue: 5, termYears: 30 });
    expect(r.result.lines.some((l) => l.group === "hoa")).toBe(false);
    expect(r.result.lines.find((l) => l.key === "assess:cfd-110m")?.monthly).toBeCloseTo(987.36 / 12, 8);
    expect(r.result.missing).toEqual([]);
  });

  it("has Spanish copy for every translated field", () => {
    const es = localizeNewHome(aeris, "es");
    expect(es.title).toBe("Aeris at Fontana");
    for (const key of ["style", "blurb", "whyBuyers", "hoa", "specialAssessments", "incentives"] as const)
      expect(es[key]).not.toBe(aeris[key]);
    es.compareToResale.forEach((line, i) => expect(line).not.toBe(aeris.compareToResale[i]));
  });

  it("keeps both SQL files in step with the seed copy", () => {
    for (const file of ["supabase/aeris_at_fontana.sql", "supabase/showcase_homes.sql"]) {
      const sql = readFileSync(file, "utf8");
      for (const text of [aeris.slug, aeris.blurb, aeris.whyBuyers, aeris.style, aeris.sqft, aeris.hoa, aeris.specialAssessments, ...aeris.compareToResale])
        expect(sql).toContain(`'${text}'`);
    }
    const sql = readFileSync("supabase/aeris_at_fontana.sql", "utf8");
    const json = /'(\{\s*"version"[\s\S]*\})'::jsonb/.exec(sql)?.[1];
    expect(JSON.parse(json ?? "null")).toEqual(aeris.financials);
  });
});
