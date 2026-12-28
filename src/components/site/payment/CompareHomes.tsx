import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { usePublicListings, isClosedListing } from "@/lib/listings";
import { usePublicShowcaseHomes } from "@/lib/showcaseHomes";
import { useFinanceSettings } from "@/lib/finance/store";
import { formatCurrency } from "@/lib/mortgage";
import { fill } from "@/lib/i18n";
import { reconcileDisplay } from "@/lib/finance/engine";
import { formatIsoDate, useFinanceCopy } from "@/lib/finance/copy";
import {
  PROGRAMS,
  TERM_OPTIONS,
  defaultScenario,
  resolvePayment,
  type FinanceSubject,
  type Scenario,
} from "@/lib/finance/resolve";
import { listingSubject, showcaseSubject } from "@/lib/finance/subjects";
import type { LoanProgram } from "@/lib/finance/types";
import { PercentDraftInput } from "./controls";
import { lineLabel, missingText } from "./PaymentEstimator";
import { formatRatePercent } from "@/lib/finance/rates";

type Financing = Pick<Scenario, "program" | "downValue" | "termYears" | "rateOverride">;

function readFinancing(p: URLSearchParams): Financing | null {
  if (!p.get("prog") && p.get("dp") === null) return null;
  const prog = p.get("prog");
  const program = (PROGRAMS as string[]).includes(prog || "") ? (prog as LoanProgram) : "conventional";
  const dp = Number(p.get("dp"));
  const term = Number(p.get("term"));
  const rate = p.get("rate");
  return {
    program,
    downValue: Number.isFinite(dp) && dp >= 0 && dp <= 100 && p.get("dp") !== null ? dp : 5,
    termYears: (TERM_OPTIONS as readonly number[]).includes(term) ? term : 30,
    rateOverride: rate !== null && Number.isFinite(Number(rate)) && Number(rate) <= 20 ? Number(rate) : null,
  };
}

/** Two homes, one set of financing assumptions, each with its own costs. */
export function CompareHomes() {
  const { c, locale } = useFinanceCopy();
  const [params, setParams] = useSearchParams();
  const listings = usePublicListings();
  const showcases = usePublicShowcaseHomes();
  const { settings, ready } = useFinanceSettings();
  const [a, setA] = useState(params.get("a") || "");
  const [b, setB] = useState(params.get("b") || "");
  const [fin, setFin] = useState<Financing>(() => readFinancing(params) ?? { program: "conventional", downValue: 5, termYears: 30, rateOverride: null });
  const financingFromUrl = useMemo(() => readFinancing(params) !== null, [params]);
  const today = useMemo(() => new Date(), []);

  const subjects = useMemo(() => {
    const map = new Map<string, FinanceSubject>();
    for (const l of listings.data ?? []) if (!isClosedListing(l)) {
      const s = listingSubject(l);
      if (s.price) map.set(s.ref, s);
    }
    for (const h of showcases.data ?? []) {
      const s = showcaseSubject(h);
      if (s.price) map.set(s.ref, s);
    }
    return map;
  }, [listings.data, showcases.data]);

  const appliedDefault = useRef(financingFromUrl);
  useEffect(() => {
    if (appliedDefault.current || !ready) return;
    const subject = subjects.get(a) ?? subjects.get(b);
    if (!subject) return;
    const d = defaultScenario(subject, settings);
    appliedDefault.current = true;
    setFin({ program: d.program, downValue: d.downValue, termYears: d.termYears, rateOverride: null });
  }, [a, b, ready, settings, subjects]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (a) next.set("a", a);
    if (b) next.set("b", b);
    if (appliedDefault.current || a || b) {
      next.set("prog", fin.program);
      next.set("dp", String(fin.downValue));
      next.set("term", String(fin.termYears));
      if (fin.rateOverride !== null) next.set("rate", String(fin.rateOverride));
    }
    if (next.toString() !== params.toString()) setParams(next, { replace: true, preventScrollReset: true });
  }, [a, b, fin, params, setParams]);

  const resolveFor = (ref: string) => {
    const subject = subjects.get(ref);
    if (!subject || !ready) return null;
    return {
      subject,
      r: resolvePayment(
        subject,
        { ...defaultScenario(subject, settings), ...fin, downMode: "percent" },
        settings,
        today,
      ),
    };
  };
  const ra = resolveFor(a);
  const rb = resolveFor(b);
  const planning = ra?.r.rate ?? rb?.r.rate;

  const select = (value: string, onChange: (v: string) => void, label: string, testId: string) => (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold">{label}</span>
      <select
        className="mt-2 w-full border border-gray-300 bg-white px-3 py-2.5 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-testid={testId}
      >
        <option value="">{c.compareChoose}</option>
        <optgroup label={c.compareListings}>
          {[...subjects.values()].filter((s) => s.kind === "listing").map((s) => (
            <option key={s.ref} value={s.ref}>
              {s.title} · {formatCurrency(s.price ?? 0)}
            </option>
          ))}
        </optgroup>
        <optgroup label={c.compareShowcases}>
          {[...subjects.values()].filter((s) => s.kind === "showcase").map((s) => (
            <option key={s.ref} value={s.ref}>
              {s.title} · {fill(c.exampleAt, { price: formatCurrency(s.price ?? 0) })}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );

  const column = (x: ReturnType<typeof resolveFor>, testId: string) => {
    if (!x) return <div className="border border-dashed border-gray-300 bg-white/60 p-6 text-sm text-gray-400">{c.compareChoose}</div>;
    const { subject, r } = x;
    const d = reconcileDisplay(r.result);
    return (
      <div className="border border-gray-200 bg-white p-6" data-testid={testId}>
        <p className="font-serif text-xl">{subject.title}</p>
        <p className="text-xs text-gray-500">
          {subject.priceKind === "list" ? formatCurrency(r.price) : fill(c.exampleAt, { price: formatCurrency(r.price) })}
          {subject.location ? ` · ${subject.location}` : ""}
        </p>
        <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400">
          {r.result.isSubtotal ? c.subtotal : c.housingCost}
        </p>
        <p className="font-serif text-3xl tabular-nums" data-total={d.total}>
          {formatCurrency(d.total)}<span className="text-sm text-gray-400">/{c.mo}</span>
        </p>
        <ul className="mt-3 space-y-1 text-sm">
          <li className="flex justify-between gap-3"><span className="text-gray-600">{c.pi}</span><span className="tabular-nums font-semibold">{formatCurrency(d.pi)}</span></li>
          {r.result.lines.filter((l) => !l.missing && !l.excluded).map((l) => (
            <li key={l.key} className="flex justify-between gap-3">
              <span className="text-gray-600">{lineLabel(l, c, r.result.program)} <span className="text-[10px] text-gray-400">({c.status[r.meta[l.key]?.status ?? "estimated"]})</span></span>
              <span className="tabular-nums font-semibold">{formatCurrency(d.lines[l.key] ?? l.monthly)}</span>
            </li>
          ))}
        </ul>
        {r.result.missing.length > 0 && (
          <ul className="mt-3 space-y-0.5 text-[12px] text-amber-800">
            {r.result.missing.map((l) => <li key={l.key}>{missingText(l, r.meta, c)}</li>)}
          </ul>
        )}
        <Link
          to={subject.kind === "listing" ? `/listing/${subject.ref.slice(8)}` : `/new-homes/${encodeURIComponent(subject.ref.slice(9))}`}
          className="mt-4 inline-block text-[11px] font-bold uppercase tracking-[0.14em] underline decoration-[#c9a84c] underline-offset-4"
        >
          {subject.title} →
        </Link>
      </div>
    );
  };

  const diff = ra && rb ? Math.abs(reconcileDisplay(ra.r.result).total - reconcileDisplay(rb.r.result).total) : null;

  return (
    <section className="mb-14" data-testid="compare-homes">
      <h2 className="font-serif text-3xl md:text-4xl mb-3 text-[#1a1a1a]">{c.compareTitle}</h2>
      <p className="text-gray-600 max-w-2xl mb-6 leading-relaxed">{c.compareLead}</p>
      <div className="border border-gray-200 bg-white p-5 mb-6">
        <p className="text-[10px] uppercase tracking-widest text-[#c9a84c] font-bold mb-3">{c.compareFinancing}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <label className="block">
            <span className="text-xs text-gray-500">{c.inputs.program}</span>
            <select className="mt-1 w-full border border-gray-300 px-2 py-2" value={fin.program} onChange={(e) => setFin({ ...fin, program: e.target.value as LoanProgram })}>
              {PROGRAMS.map((p) => <option key={p} value={p}>{c.programs[p]}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">{c.inputs.down} (%)</span>
            <div className="mt-1 flex items-center border border-gray-300 px-2">
              <PercentDraftInput value={fin.downValue} onCommit={(n) => setFin({ ...fin, downValue: n })} decimals={1} ariaLabel={c.inputs.down} className="w-full border-0 bg-transparent py-2 text-sm outline-none" />
              <span className="text-gray-400">%</span>
            </div>
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">{c.inputs.term}</span>
            <select className="mt-1 w-full border border-gray-300 px-2 py-2" value={fin.termYears} onChange={(e) => setFin({ ...fin, termYears: Number(e.target.value) })}>
              {TERM_OPTIONS.map((y) => <option key={y} value={y}>{y} {c.inputs.years}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">{c.inputs.rate}</span>
            <div className="mt-1 flex items-center border border-gray-300 px-2">
              <PercentDraftInput value={fin.rateOverride ?? planning?.ratePercent ?? 0} onCommit={(n) => setFin({ ...fin, rateOverride: n })} max={20} decimals={3} ariaLabel={c.inputs.rate} className="w-full border-0 bg-transparent py-2 text-sm outline-none" />
              <span className="text-gray-400">%</span>
            </div>
          </label>
        </div>
        {planning && fin.rateOverride === null && (
          <p className="mt-2 text-[11px] text-gray-500">
            {planning.stale
              ? fill(c.rateStale, { rate: formatRatePercent(planning.ratePercent ?? 0), date: formatIsoDate(planning.asOf, locale) })
              : fill(c.rateFresh, { date: formatIsoDate(planning.asOf, locale) })}
          </p>
        )}
      </div>
      <div className="grid md:grid-cols-2 gap-6 mb-4">
        {select(a, setA, c.compareHomeA, "compare-a")}
        {select(b, setB, c.compareHomeB, "compare-b")}
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        {column(ra, "compare-col-a")}
        {column(rb, "compare-col-b")}
      </div>
      {diff !== null && (
        <p className="mt-4 font-serif text-xl" data-testid="compare-diff">{fill(c.compareDiff, { amount: formatCurrency(diff) })}</p>
      )}
      <p className="mt-3 text-[11px] text-gray-400 max-w-2xl">{c.disclaimer}</p>
    </section>
  );
}
