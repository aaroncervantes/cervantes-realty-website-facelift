import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, RotateCcw, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { buyTypeform } from "@/lib/typeform";
import { fill, useLang } from "@/lib/i18n";
import { formatCurrency, formatCurrencyAmount } from "@/lib/mortgage";
import { reconcileDisplay, type LineGroup, type PaymentLine } from "@/lib/finance/engine";
import { formatIsoDate, useFinanceCopy, type FinanceCopy } from "@/lib/finance/copy";
import { PROGRAMS, TERM_OPTIONS, type LineMeta, type ResolvedPayment } from "@/lib/finance/resolve";
import type { LoanProgram } from "@/lib/finance/types";
import {
  COLORS,
  DOWN_SLIDER_MAX,
  DOWN_SLIDER_STEP,
  DollarMark,
  FieldLabel,
  LegendRow,
  MoneyDraftInput,
  PaymentDonut,
  PercentDraftInput,
  PRICE_DRAG_SNAP,
  PRICE_SLIDER_STEP,
  RangeSlider,
  formatDownPercent,
  priceSliderBounds,
  usePaymentCountUp,
} from "./controls";
import type { PaymentScenarioState } from "./usePaymentScenario";
import { formatRatePercent } from "@/lib/finance/rates";

const GROUP_COLORS: Record<LineGroup, string> = {
  mi: COLORS.mip,
  tax: COLORS.tax,
  assessment: "#d8c38a",
  insurance: COLORS.ins,
  hoa: COLORS.hoa,
  other: "#b8b4ac",
};

export function lineLabel(line: PaymentLine, c: FinanceCopy, program: LoanProgram): string {
  if (line.key === "mi") return program === "fha" ? c.miFha : c.miConv;
  if (line.label && line.key !== "hoa:buyer" && line.key !== "assess:buyer") return line.label;
  if (line.group === "assessment" && line.key.startsWith("assess:"))
    return line.kind === "mello_roos" || line.kind === "cfd" || !line.kind ? c.melloRoos : c.otherAssessment;
  return c.groups[line.group];
}

export function missingText(line: PaymentLine, meta: Record<string, LineMeta>, c: FinanceCopy): string {
  if (line.key === "hoa") return c.missing.hoa;
  if (line.key === "assessments") return c.missing.assessments;
  if (line.key === "tax") return c.missing.tax;
  if (line.key === "mi") return c.missing.mi;
  if (line.key === "ins") return meta.ins?.basis?.kind === "ho6_needed" ? c.missing.insHo6 : c.missing.ins;
  return fill(c.missing.item, { label: line.label || c.groups[line.group] });
}

function basisText(meta: LineMeta | undefined, c: FinanceCopy): string {
  const b = meta?.basis;
  if (!b) return "";
  switch (b.kind) {
    case "rate_of_price":
      return `${fill(c.basisRate, { rate: formatRatePercent(b.ratePercent), base: formatCurrency(b.base) })}${b.proxy ? ` · ${c.basisProxy}` : ""}`;
    case "fixed_annual":
      return fill(c.basisAnnual, { amount: formatCurrency(b.annual) });
    case "fixed_monthly":
      return fill(c.basisMonthly, { amount: formatCurrency(b.monthly) });
    case "program":
      return fill(c.basisProgram, { rate: formatRatePercent(b.ratePercent), base: formatCurrency(b.base) });
    case "pmi_quote_needed":
      return c.basisPmiQuote;
    case "ho6_needed":
      return c.basisHo6;
    case "combined":
      return c.basisCombined;
  }
}

export function paymentContextUrl(base: string, ref: string, r: ResolvedPayment): string {
  if (ref === "example") return base;
  const join = base.includes("?") ? "&" : "?";
  const [path, hash] = base.split("#");
  const q = new URLSearchParams();
  q.set("property", ref);
  if (r.record.plan) q.set("plan", r.record.plan.id);
  q.set("loan", `${r.input.program}-${Math.round(r.result.downPercent * 10) / 10}-${r.input.termYears}`);
  const pending = Array.from(new Set(r.result.missing.map((l) => l.group)));
  if (pending.length) q.set("pending", pending.join(","));
  return `${path}${join}${q.toString()}${hash ? `#${hash}` : ""}`;
}

interface Props {
  state: PaymentScenarioState;
  variant?: "page" | "sidebar";
  title?: string;
  showLinkToFull?: boolean;
  showPreapproval?: boolean;
  showCompare?: boolean;
  verifyHref?: string;
  verifyExternal?: boolean;
  className?: string;
  id?: string;
}

export function PaymentEstimator({
  state,
  variant = "sidebar",
  title,
  showLinkToFull = false,
  showPreapproval = false,
  showCompare = false,
  verifyHref,
  verifyExternal = false,
  className = "",
  id,
}: Props) {
  const { t } = useLang();
  const { c, locale } = useFinanceCopy();
  const reduced = usePrefersReducedMotion();
  const isPage = variant === "page";
  const { subject, scenario, update, reset, resolved, isDefault, shareQuery } = state;
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [donutDrawn, setDonutDrawn] = useState(reduced);
  const [pulse, setPulse] = useState(false);
  const [loanShown, setLoanShown] = useState(reduced);
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.("(max-width: 480px)").matches,
  );
  const donutWrapRef = useRef<HTMLDivElement>(null);
  const loanRef = useRef<HTMLDivElement>(null);
  const pulseSkip = useRef(true);
  const total = resolved ? resolved.result.monthlyTotal : 0;
  const shown = usePaymentCountUp(total, reduced);
  const display = useMemo(() => (resolved ? reconcileDisplay(resolved.result) : null), [resolved]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 480px)");
    const apply = () => setNarrow(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (pulseSkip.current) {
      pulseSkip.current = false;
      return;
    }
    if (reduced) return;
    setPulse(false);
    const idPulse = requestAnimationFrame(() => setPulse(true));
    const clear = window.setTimeout(() => setPulse(false), 500);
    return () => {
      cancelAnimationFrame(idPulse);
      window.clearTimeout(clear);
    };
  }, [total, reduced]);

  useEffect(() => {
    if (reduced) {
      setDonutDrawn(true);
      return;
    }
    const el = donutWrapRef.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setDonutDrawn(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDonutDrawn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35, rootMargin: "0px 0px -24px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, resolved]);

  useEffect(() => {
    if (reduced) {
      setLoanShown(true);
      return;
    }
    const el = loanRef.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setLoanShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLoanShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, resolved]);

  const shell = isPage
    ? "overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-28px_rgba(26,26,26,0.55)] ring-1 ring-black/5"
    : "border border-black/5 bg-white p-6 md:p-7";

  if (!subject) return null;
  if (!resolved || !display) {
    return (
      <div className={`${shell} ${className}`} id={id}>
        <p className={`text-sm text-gray-400 ${isPage ? "p-7" : ""}`}>{c.loadingHome}</p>
      </div>
    );
  }

  const r = resolved.result;
  const meta = resolved.meta;
  const program = r.program;
  const price = resolved.price;
  const plans = (subject.financials.plans ?? []).filter((p) => p.available !== false);
  const donutSize = isPage ? (narrow ? 108 : 156) : narrow ? 96 : 112;

  const visibleLines = r.lines.filter((l) => !l.missing && !l.excluded && l.monthly > 0);
  const segments = [
    { key: "pi", value: r.monthlyPI, color: COLORS.pi },
    ...visibleLines.map((l) => ({ key: l.key, value: l.monthly, color: GROUP_COLORS[l.group] })),
  ];
  const segTotal = segments.reduce((s, x) => s + x.value, 0) || 1;

  const warnings = Array.from(new Map(r.warnings.map((w) => [w.code, w])).values()).filter(
    (w) => w.code !== "no_county_limits",
  );

  const upfront =
    program === "fha" || program === "va"
      ? program === "va" && scenario.vaExempt
        ? c.upfrontVaExempt
        : `${fill(program === "fha" ? c.upfrontFha : c.upfrontVa, {
            pct: r.upfrontFeePercent.toFixed(2),
            amount: formatCurrency(r.upfrontFee),
          })} · ${scenario.financeFee ? c.financed : c.paidAtClosing}`
      : null;

  const toggleExclude = (g: LineGroup, include: boolean) =>
    update({
      exclude: include ? scenario.exclude.filter((x) => x !== g) : Array.from(new Set([...scenario.exclude, g])),
    });
  const setEdit = (patch: Partial<typeof scenario.edits>) =>
    update({ edits: { ...scenario.edits, ...patch } });

  const sumGroup = (g: LineGroup) => {
    const ls = r.lines.filter((l) => l.group === g);
    if (!ls.length || ls.some((l) => l.missing)) return null;
    return ls.reduce((s, l) => s + l.monthly, 0);
  };
  const hoaMonthly = sumGroup("hoa");
  const assessMonthly = sumGroup("assessment");
  const insMonthly = sumGroup("insurance");
  const hoaValue =
    typeof scenario.edits.hoaMonthly === "number"
      ? scenario.edits.hoaMonthly
      : r.lines.some((l) => l.group === "hoa")
        ? hoaMonthly
        : 0;
  const assessValue =
    typeof scenario.edits.assessmentsAnnual === "number"
      ? scenario.edits.assessmentsAnnual
      : r.lines.some((l) => l.group === "assessment")
        ? assessMonthly === null
          ? null
          : assessMonthly * 12
        : 0;
  const insValue =
    typeof scenario.edits.insuranceAnnual === "number"
      ? scenario.edits.insuranceAnnual
      : insMonthly === null
        ? null
        : insMonthly * 12;
  const taxBasis = meta.tax?.basis;
  const taxRate =
    typeof scenario.edits.taxRatePercent === "number"
      ? scenario.edits.taxRatePercent
      : taxBasis?.kind === "rate_of_price"
        ? taxBasis.ratePercent
        : null;
  const miLine = r.lines.find((l) => l.key === "mi");

  const chip = (active: boolean) =>
    `rounded-full px-2.5 py-2 text-[12px] font-semibold transition-colors ${
      active
        ? "bg-white text-[#1a1a1a] ring-2 ring-[#c9a84c]"
        : "bg-white/80 text-[#1a1a1a] ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
    }`;
  const inputShell =
    "flex items-center rounded-xl bg-white border border-black/10 focus-within:border-[#c9a84c] focus-within:ring-2 focus-within:ring-[#c9a84c]/25 transition-[box-shadow,border-color]";
  const bounds = priceSliderBounds(Math.max(subject.price ?? price, price));
  const downMax = Math.max(DOWN_SLIDER_MAX, Math.ceil(r.downPercent));
  const downPercentShown = scenario.downMode === "percent" ? scenario.downValue : r.downPercent;

  const focusSeg = (key: string) => () => setActiveKey(key);
  const clearSeg = () => setActiveKey(null);

  const loanField = (index: number, children: ReactNode) => (
    <div
      className={`cr-loan-field ${loanShown ? "cr-loan-field-in" : ""}`}
      style={reduced ? undefined : { transitionDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      {children}
    </div>
  );

  const costRow = (group: LineGroup, label: string, input: ReactNode, metaKey: string, segKey: string) => {
    const present = r.lines.some((l) => l.group === group);
    const included = !scenario.exclude.includes(group);
    return (
      <div className="grid grid-cols-[1fr_auto] items-end gap-3" key={group}>
        <label className="block min-w-0">
          <FieldLabel>{label}</FieldLabel>
          <div
            className={`mt-1.5 ${inputShell} ${
              activeKey === segKey ? "border-[#c9a84c] ring-2 ring-[#c9a84c]/25" : ""
            }`}
          >
            {input}
          </div>
        </label>
        {present && (
          <label className="mb-2 flex items-center gap-1.5 text-[11px] text-gray-600">
            <input
              type="checkbox"
              className="cr-check"
              checked={included}
              onChange={(e) => toggleExclude(group, e.target.checked)}
            />
            {c.inputs.include}
          </label>
        )}
        <span className="sr-only">{metaKey}</span>
      </div>
    );
  };

  const metaKeyFor = (g: LineGroup) => r.lines.find((x) => x.group === g)?.key ?? g;

  const pendingNotes = [
    ...r.missing.map((l) => missingText(l, meta, c)),
    ...(r.excluded.length
      ? [
          fill(c.excludedNote, {
            list: Array.from(new Set(r.excluded.map((l) => c.groups[l.group]))).join(", "),
          }),
        ]
      : []),
  ];

  const payoff =
    program === "cash"
      ? "—"
      : new Date(state.today.getFullYear() + scenario.termYears, state.today.getMonth()).toLocaleDateString(locale, {
          month: "short",
          year: "numeric",
        });

  const paymentBlock = (
    <div className={isPage ? "p-5 md:p-7 bg-white" : "pb-6"} data-testid="payment-estimator">
      {!isPage && (
        <h3 className="cr-payment-card-title mb-2">{title ?? t.estimatePayment}</h3>
      )}
      {(isPage || !title) && (
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400 mb-1.5" data-testid="payment-label">
          {t.monthlyPaymentLabel}
        </p>
      )}
      <div className="min-w-0">
        <p
          className={`cr-payment-amount text-[2.35rem] md:text-[2.75rem] leading-none text-[#1a1a1a] ${
            pulse ? "cr-payment-pulse" : ""
          }`}
        >
          <span className="sr-only">$</span>
          <span className="cr-payment-dollar" aria-hidden>
            <DollarMark />
          </span>
          <span data-testid="payment-total" data-total={display.total}>
            {formatCurrencyAmount(reduced ? display.total : Math.abs(shown - total) < 0.5 ? display.total : shown)}
          </span>
        </p>
        <p className="mt-1.5 text-[13px] leading-snug text-gray-500" data-testid="payment-summary">
          {program === "cash"
            ? c.summaryCash
            : fill(t.atRateTerm, {
                rate: formatRatePercent(resolved.rate.used),
                term: scenario.termYears,
              })}
        </p>
        {pendingNotes.length > 0 && (
          <p className="mt-1.5 text-[12px] leading-snug text-gray-500" data-testid="payment-missing">
            {pendingNotes.join(" · ")}
          </p>
        )}
      </div>

      <div className="cr-assume-row mt-3" aria-label={t.assumptionsLabel}>
        {program !== "cash" && (
          <label className="cr-assume-chip">
            <PercentDraftInput
              value={resolved.rate.used}
              onCommit={(n) => update({ rateOverride: Math.min(20, n) })}
              max={20}
              decimals={3}
              className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
              ariaLabel={t.interestRate}
            />
            <span className="cr-assume-chip-label">% {t.assumeRateShort}</span>
          </label>
        )}
        {program !== "cash" && (
          <label className="cr-assume-chip">
            <select
              value={scenario.termYears}
              onChange={(e) => update({ termYears: Number(e.target.value), offerId: null })}
              aria-label={t.loanTerm}
            >
              {TERM_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <span className="cr-assume-chip-label">{t.yrSuffix}</span>
          </label>
        )}
        <label className="cr-assume-chip">
          <PercentDraftInput
            value={taxRate ?? 0}
            onCommit={(n) => setEdit({ taxRatePercent: n })}
            max={20}
            decimals={2}
            className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
            ariaLabel={t.taxRateAnnualLabel}
            onFocus={focusSeg(metaKeyFor("tax"))}
            onBlur={clearSeg}
          />
          <span className="cr-assume-chip-label">% {t.assumeTaxShort}</span>
        </label>
        <label className="cr-assume-chip">
          <span className="cr-assume-chip-currency" aria-hidden>
            <DollarMark />
          </span>
          <MoneyDraftInput
            value={hoaValue === null ? null : Math.round(hoaValue)}
            placeholder="—"
            onCommit={(n) => setEdit({ hoaMonthly: n })}
            className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
            ariaLabel={t.hoaMonthlyLabel}
            onFocus={focusSeg(metaKeyFor("hoa"))}
            onBlur={clearSeg}
          />
          <span className="cr-assume-chip-label">{t.assumeHoaShort}</span>
        </label>
      </div>

      <div ref={donutWrapRef} className="mt-6 flex items-center gap-3 sm:gap-5">
        <PaymentDonut
          segments={segments}
          size={donutSize}
          activeKey={activeKey}
          onActiveKey={setActiveKey}
          drawn={donutDrawn}
        />
        <ul className="min-w-0 flex-1 space-y-1 text-sm">
          {program !== "cash" && (
            <LegendRow
              segKey="pi"
              color={COLORS.pi}
              label={t.principalInterest}
              amount={r.monthlyPI}
              amountText={formatCurrency(display.pi)}
              share={r.monthlyPI / segTotal}
              activeKey={activeKey}
              onActiveKey={setActiveKey}
            />
          )}
          {visibleLines.map((l) => (
            <LegendRow
              key={l.key}
              segKey={l.key}
              color={GROUP_COLORS[l.group]}
              label={
                l.group === "tax"
                  ? t.propertyTaxes
                  : l.group === "insurance"
                    ? t.homeInsurance
                    : l.group === "hoa"
                      ? "HOA"
                      : l.key === "mi"
                        ? program === "fha"
                          ? "MIP"
                          : "PMI"
                        : l.group === "assessment"
                          ? c.melloRoos
                          : lineLabel(l, c, program)
              }
              amount={l.monthly}
              amountText={formatCurrency(display.lines[l.key] ?? l.monthly)}
              share={l.monthly / segTotal}
              activeKey={activeKey}
              onActiveKey={setActiveKey}
            />
          ))}
        </ul>
      </div>

      <dl
        className={`cr-totals-strip mt-6 grid grid-cols-3 rounded-xl border border-black/10 py-3.5 text-sm ${
          pulse ? "cr-totals-pulse" : ""
        }`}
      >
        <div className="min-w-0 px-3 sm:px-4">
          <dt className="cr-totals-label">{t.loanAmount}</dt>
          <dd className="cr-totals-value">{formatCurrency(r.loanAmount)}</dd>
        </div>
        <div className="min-w-0 border-l border-black/[0.08] px-3 sm:px-4">
          <dt className="cr-totals-label">{t.totalInterestPaid}</dt>
          <dd className="cr-totals-value">{formatCurrency(r.totalInterest)}</dd>
        </div>
        <div className="min-w-0 border-l border-black/[0.08] px-3 sm:px-4">
          <dt className="cr-totals-label">{t.payoffDate}</dt>
          <dd className="cr-totals-value">{payoff}</dd>
        </div>
      </dl>
    </div>
  );

  const inputs = (
    <div
      ref={loanRef}
      className={isPage ? "bg-[#f3f1ec] p-5 md:p-7" : "border-t border-black/[0.06] pt-6"}
    >
      <h3 className="font-serif font-medium tracking-tight text-[#1a1a1a] mb-5 text-2xl">{t.loanDetails}</h3>

      <div className="grid gap-4">
        {loanField(
          0,
          <div>
            <FieldLabel>{c.inputs.program}</FieldLabel>
            <div
              className={`mt-1.5 grid gap-1.5 ${isPage && !narrow ? "grid-cols-4" : "grid-cols-2"}`}
              role="radiogroup"
              aria-label={c.inputs.program}
            >
              {PROGRAMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={scenario.program === p}
                  className={chip(scenario.program === p)}
                  onClick={() => update({ program: p, offerId: null })}
                  data-testid={`program-${p}`}
                >
                  {c.programs[p]}
                </button>
              ))}
            </div>
          </div>,
        )}

        {plans.length > 0 &&
          loanField(
            1,
            <label className="block">
              <FieldLabel>{c.inputs.plan}</FieldLabel>
              <select
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm"
                value={scenario.planId ?? ""}
                onChange={(e) => update({ planId: e.target.value || null, edits: {}, offerId: null })}
              >
                <option value="">
                  {c.inputs.communityExample} ({formatCurrency(subject.price ?? 0)})
                </option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {typeof p.price.value === "number" ? ` · ${formatCurrency(p.price.value)}` : ""}
                  </option>
                ))}
              </select>
            </label>,
          )}

        {loanField(
          2,
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="shrink-0 whitespace-nowrap">
              <FieldLabel>{t.homePrice}</FieldLabel>
            </span>
            <div className="min-w-0 flex-1">
              <RangeSlider
                min={bounds.min}
                max={bounds.max}
                step={PRICE_SLIDER_STEP}
                value={price}
                onChange={(n) => setEdit({ price: Math.round(n / PRICE_DRAG_SNAP) * PRICE_DRAG_SNAP })}
                ariaLabel={t.homePrice}
                ariaValueText={formatCurrency(price)}
              />
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-[#1a1a1a]">{formatCurrency(price)}</p>
          </div>,
        )}

        {program !== "cash" &&
          loanField(
            3,
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <span className="shrink-0 whitespace-nowrap">
                <FieldLabel>{t.downPaymentLabel}</FieldLabel>
              </span>
              <div className="min-w-0 flex-1">
                <RangeSlider
                  min={0}
                  max={downMax}
                  step={DOWN_SLIDER_STEP}
                  value={Math.min(downMax, downPercentShown)}
                  onChange={(n) => update({ downMode: "percent", downValue: Math.min(downMax, n) })}
                  ariaLabel={t.downPaymentLabel}
                  ariaValueText={`${formatCurrency(r.downPayment)} · ${formatDownPercent(r.downPercent)}%`}
                />
              </div>
              <p className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-[#1a1a1a]">
                {formatCurrency(r.downPayment)}
                <span className="ml-1.5 text-[13px] font-semibold text-gray-500">
                  {formatDownPercent(r.downPercent)}%
                </span>
              </p>
            </div>,
          )}

        {program !== "cash" &&
          loanField(
            4,
            <div className="block">
              <FieldLabel>{t.loanTerm}</FieldLabel>
              <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TERM_OPTIONS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => update({ termYears: y, offerId: null })}
                    className={`rounded-full py-2.5 text-[12px] font-semibold transition-colors ${
                      scenario.termYears === y
                        ? "bg-white text-[#1a1a1a] ring-2 ring-[#c9a84c]"
                        : "bg-white/80 text-[#1a1a1a] ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                    }`}
                  >
                    {y} {t.yearsWord}
                  </button>
                ))}
              </div>
            </div>,
          )}

        {program !== "cash" &&
          loanField(
            5,
            <div className="block">
              <FieldLabel>{t.interestRate}</FieldLabel>
              <div className={`mt-1.5 grid gap-2 ${resolved.offers.length ? "grid-cols-3" : "grid-cols-2"}`}>
                <button
                  type="button"
                  onClick={() => update({ rateOverride: null, offerId: null })}
                  className={`rounded-xl px-2.5 py-3 text-left transition-colors ${
                    scenario.rateOverride === null && !scenario.offerId
                      ? "bg-[#c9a84c]/15 ring-2 ring-[#c9a84c]"
                      : "bg-white ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{t.siteRateLabel}</p>
                  <p className="mt-1 text-base font-bold tabular-nums">
                    {formatRatePercent(resolved.rate.ratePercent ?? 0)}%
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      rateOverride: scenario.rateOverride ?? resolved.rate.ratePercent ?? 0,
                      offerId: null,
                    })
                  }
                  className={`rounded-xl px-2.5 py-3 text-left transition-colors ${
                    scenario.rateOverride !== null && !scenario.offerId
                      ? "bg-[#c9a84c]/15 ring-2 ring-[#c9a84c]"
                      : "bg-white ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{t.enterOwnRate}</p>
                  <div className="mt-1 flex items-center gap-0.5">
                    <PercentDraftInput
                      value={scenario.rateOverride ?? resolved.rate.ratePercent ?? 0}
                      onCommit={(n) => update({ rateOverride: Math.min(20, n), offerId: null })}
                      max={20}
                      decimals={3}
                      className="w-full border-0 bg-transparent p-0 text-base font-bold tabular-nums outline-none"
                      ariaLabel={t.enterOwnRate}
                    />
                    <span className="text-xs text-gray-400">%</span>
                  </div>
                </button>
                {resolved.offers[0] && (
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        offerId: scenario.offerId === resolved.offers[0].offer.id ? null : resolved.offers[0].offer.id,
                        rateOverride: null,
                      })
                    }
                    className={`rounded-xl px-2.5 py-3 text-left transition-colors ${
                      scenario.offerId
                        ? "bg-[#c9a84c]/15 ring-2 ring-[#c9a84c]"
                        : "bg-white ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                    }`}
                    data-testid="offer-toggle"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8a6f28]">{c.rateTagOffer}</p>
                    <p className="mt-1 text-base font-bold tabular-nums">
                      {formatRatePercent(resolved.offers[0].offer.noteRatePercent)}%
                    </p>
                  </button>
                )}
              </div>
              <p className="mt-2 text-[11px] text-gray-500">
                {fill(t.thirtyYrUpdated, { date: formatIsoDate(resolved.rate.asOf, locale) })}
              </p>
            </div>,
          )}
      </div>

      <div className="mt-5 flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={() => setExtrasOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6f28] hover:text-[#1a1a1a] transition-colors"
        data-testid="extras-toggle"
      >
        {t.editTaxInsHoa}
        <ChevronDown className={`h-4 w-4 transition-transform ${extrasOpen ? "rotate-180" : ""}`} />
      </button>

      {extrasOpen && (
        <div className="mt-1 w-full space-y-3 rounded-xl border border-black/5 bg-white p-4" data-testid="extras-panel">
          {costRow(
            "tax",
            t.taxRateAnnualLabel,
            <>
              <PercentDraftInput
                value={taxRate ?? 0}
                onCommit={(n) => setEdit({ taxRatePercent: n })}
                max={10}
                decimals={3}
                ariaLabel={t.taxRateAnnualLabel}
                onFocus={focusSeg(metaKeyFor("tax"))}
                onBlur={clearSeg}
              />
              <span className="pr-3 text-sm text-gray-400">%</span>
            </>,
            "tax",
            metaKeyFor("tax"),
          )}
          {costRow(
            "insurance",
            c.inputs.insurance,
            <>
              <span className="pl-3 text-sm text-gray-400">$</span>
              <MoneyDraftInput
                value={insValue === null ? null : Math.round(insValue)}
                placeholder="—"
                onCommit={(n) => setEdit({ insuranceAnnual: n })}
                ariaLabel={c.inputs.insurance}
                onFocus={focusSeg("ins")}
                onBlur={clearSeg}
              />
            </>,
            "ins",
            "ins",
          )}
          {costRow(
            "hoa",
            t.hoaMonthlyLabel,
            <>
              <span className="pl-3 text-sm text-gray-400">$</span>
              <MoneyDraftInput
                value={hoaValue === null ? null : Math.round(hoaValue)}
                placeholder="—"
                onCommit={(n) => setEdit({ hoaMonthly: n })}
                ariaLabel={t.hoaMonthlyLabel}
                onFocus={focusSeg(metaKeyFor("hoa"))}
                onBlur={clearSeg}
              />
            </>,
            metaKeyFor("hoa"),
            metaKeyFor("hoa"),
          )}
          {costRow(
            "assessment",
            c.inputs.assessments,
            <>
              <span className="pl-3 text-sm text-gray-400">$</span>
              <MoneyDraftInput
                value={assessValue}
                placeholder="—"
                onCommit={(n) => setEdit({ assessmentsAnnual: n })}
                ariaLabel={c.inputs.assessments}
                onFocus={focusSeg(metaKeyFor("assessment"))}
                onBlur={clearSeg}
              />
            </>,
            metaKeyFor("assessment"),
            metaKeyFor("assessment"),
          )}
          {miLine && program === "conventional" &&
            costRow(
              "mi",
              c.inputs.pmi,
              <>
                <PercentDraftInput
                  value={scenario.edits.pmiPercent ?? r.miAnnualPercent ?? 0}
                  onCommit={(n) => setEdit({ pmiPercent: n })}
                  max={5}
                  decimals={2}
                  ariaLabel={c.inputs.pmi}
                />
                <span className="pr-3 text-sm text-gray-400">%</span>
              </>,
              "mi",
              "mi",
            )}
          {program === "va" && (
            <div>
              <FieldLabel>{c.inputs.vaUse}</FieldLabel>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["first", c.inputs.vaFirst, { vaFirstUse: true, vaExempt: false }],
                    ["subsequent", c.inputs.vaSubsequent, { vaFirstUse: false, vaExempt: false }],
                    ["exempt", c.inputs.vaExempt, { vaFirstUse: true, vaExempt: true }],
                  ] as const
                ).map(([k, label, patch]) => {
                  const active = k === "exempt" ? scenario.vaExempt : !scenario.vaExempt && scenario.vaFirstUse === (k === "first");
                  return (
                    <button key={k} type="button" className={chip(active)} onClick={() => update(patch)}>
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {(program === "fha" || (program === "va" && !scenario.vaExempt)) && (
            <label className="flex items-center gap-2 text-[12px] text-gray-600">
              <input
                type="checkbox"
                className="cr-check"
                checked={scenario.financeFee}
                onChange={(e) => update({ financeFee: e.target.checked })}
              />
              {c.inputs.financeFee}
            </label>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setAssumptionsOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6f28] hover:text-[#1a1a1a] transition-colors"
        data-testid="assumptions-toggle"
      >
        {t.assumptionsDetail}
        <ChevronDown className={`h-4 w-4 transition-transform ${assumptionsOpen ? "rotate-180" : ""}`} />
      </button>
      </div>

      {assumptionsOpen && (
        <div className="mt-3 space-y-2 rounded-xl border border-black/5 bg-white p-4 text-[12px] leading-snug text-gray-600" data-testid="assumptions-panel">
          {program !== "cash" && (
            <p>
              {c.programs[program]} · {formatDownPercent(r.downPercent)}% · {formatRatePercent(resolved.rate.used)}%
              {resolved.rate.overridden ? ` · ${c.rateTagOwn}` : ` · ${fill(resolved.rate.stale ? c.rateTagStale : c.rateTagPlanning, { date: formatIsoDate(resolved.rate.asOf, locale) })}`}
            </p>
          )}
          {r.mipDuration && <p>{r.mipDuration === "eleven_years" ? c.mipEleven : c.mipTerm}</p>}
          {upfront && <p>{upfront}</p>}
          {warnings.map((w) => (
            <p key={w.code}>
              {fill(c.warnings[w.code], {
                program: "program" in w ? c.programs[w.program] : "",
                min: "minPercent" in w ? w.minPercent : "",
                year: "year" in w ? w.year : "",
                limit: "limit" in w ? formatCurrency(w.limit) : "",
                down: "downPercent" in w ? w.downPercent : "",
              })}
            </p>
          ))}
          {r.lines
            .filter((l) => !l.excluded)
            .map((l) => {
              const lineMeta = meta[l.key];
              const bits = [lineLabel(l, c, program), lineMeta ? c.status[lineMeta.status] : "", basisText(lineMeta, c), lineMeta?.source]
                .filter(Boolean)
                .join(" · ");
              return bits ? <p key={l.key}>{bits}</p> : null;
            })}
          <p>{c.supplemental}</p>
          {r.lines.some((l) => l.group === "hoa" && !l.missing) && <p>{c.outsideEscrow}</p>}
          {verifyHref && r.missing.length > 0 && (
            <a
              href={verifyHref}
              {...(verifyExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-[#1a1a1a] underline decoration-[#c9a84c] underline-offset-4"
            >
              {c.verify}
            </a>
          )}
          {resolved.offers.map(({ offer, schedule }) => {
            const active = scenario.offerId === offer.id;
            return (
              <div key={offer.id} className="pt-1">
                <p>
                  {fill(c.offerLine, {
                    label: offer.label,
                    rate: formatRatePercent(offer.noteRatePercent),
                    term: offer.termYears,
                    program: offer.program === "any" ? "" : c.programs[offer.program],
                    date: formatIsoDate(offer.expiresAt, locale),
                  })}
                </p>
                {active && offer.buydown !== "none" && (
                  <ul className="mt-1 space-y-0.5 tabular-nums">
                    {schedule.map((row) => (
                      <li key={row.label}>
                        {c.buydown[row.label]}: {formatCurrency(row.payment)} @ {formatRatePercent(row.ratePercent)}%
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] underline decoration-[#c9a84c] underline-offset-4"
                  onClick={() => update({ offerId: active ? null : offer.id })}
                >
                  {active ? c.removeOffer : c.applyOffer}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const footer = (
    <div className={isPage ? "bg-white px-5 md:px-7 pb-5 md:pb-7 pt-2 space-y-2.5" : "mt-6 space-y-2.5"}>
      {showPreapproval && (
        <a
          href={paymentContextUrl(buyTypeform("calculator"), subject.ref, resolved)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center rounded-xl bg-[#1a1a1a] px-6 py-4 text-sm font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#c9a84c]"
          data-testid="payment-cta"
        >
          {t.getMyRateCta}
        </a>
      )}
      {showPreapproval && (
        <p className="flex items-center justify-center gap-1.5 text-[12px] text-gray-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#c9a84c]" />
          {t.noCreditImpact}
        </p>
      )}
      {showLinkToFull && (
        <Link
          to={`/calculator?${shareQuery}${subject.kind === "example" && scenario.edits.price === undefined ? `&e_price=${Math.round(price)}` : ""}`}
          className="block text-center text-[11px] font-bold uppercase tracking-[0.14em] text-[#1a1a1a] hover:text-[#c9a84c] transition-colors"
          data-testid="open-full-calculator"
        >
          {t.openFullCalc}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1a1a1a]">
        {showCompare && subject.kind !== "example" && (
          <Link to={`/compare?a=${encodeURIComponent(subject.ref)}`} className="hover:text-[#c9a84c]" data-testid="compare-link">
            {c.compare}
          </Link>
        )}
        {!isDefault && (
          <button
            type="button"
            className="hover:text-[#c9a84c]"
            data-testid="share-link"
            onClick={() => {
              const path =
                subject.kind === "listing"
                  ? `/listing/${subject.ref.slice(8)}`
                  : subject.kind === "showcase"
                    ? `/new-homes/${encodeURIComponent(subject.ref.slice(9))}`
                    : "/calculator";
              const url = `${window.location.origin}${path}?${shareQuery}`;
              const clip = navigator.clipboard;
              if (!clip) {
                window.prompt(c.shareLink, url);
                return;
              }
              clip.writeText(url).then(
                () => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                },
                () => window.prompt(c.shareLink, url),
              );
            }}
          >
            {copied ? c.linkCopied : c.shareLink}
          </button>
        )}
        {!isDefault && subject.kind !== "example" && (
          <button type="button" onClick={reset} className="inline-flex items-center gap-1 hover:text-[#c9a84c]" data-testid="reset-home">
            <RotateCcw className="h-3 w-3" /> {c.reset}
          </button>
        )}
      </div>
      <p className="text-[11px] text-gray-400 leading-relaxed text-center pt-1">{t.mortgageDisclaimer}</p>
    </div>
  );

  return (
    <Reveal className={`${shell} ${className}`}>
      <div id={id}>
        {paymentBlock}
        {inputs}
        {footer}
      </div>
    </Reveal>
  );
}
