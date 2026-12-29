import { useEffect, useRef, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ChevronDown, RotateCcw, ShieldCheck } from "lucide-react";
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

function StatusBadge({ meta, c, locale }: { meta?: LineMeta; c: FinanceCopy; locale: string }) {
  if (!meta) return null;
  const tone =
    meta.status === "verified"
      ? "bg-emerald-50 text-emerald-700"
      : meta.status === "buyer_edited"
        ? "bg-[#1a1a1a]/[0.06] text-[#1a1a1a]"
        : meta.status === "unknown"
          ? "bg-amber-50 text-amber-800"
          : "bg-[#c9a84c]/15 text-[#8a6f28]";
  const date = meta.status === "verified" && meta.checkedAt ? ` · ${formatIsoDate(meta.checkedAt, locale)}` : "";
  return (
    <span className={`inline-flex rounded-full px-1.5 py-[1px] text-[10px] font-semibold ${tone}`}>
      {c.status[meta.status]}
      {date}
    </span>
  );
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

  const [advanced, setAdvanced] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const total = resolved ? resolved.result.monthlyTotal : 0;
  const shown = usePaymentCountUp(total, reduced);
  const display = useMemo(() => (resolved ? reconcileDisplay(resolved.result) : null), [resolved]);

  const shell = isPage
    ? "overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-28px_rgba(26,26,26,0.55)] ring-1 ring-black/5"
    : "border border-black/5 bg-white p-6 md:p-7";

  const readyToDraw = !!resolved;
  const [donutDrawn, setDonutDrawn] = useState(reduced);
  const [pulse, setPulse] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const donutWrapRef = useRef<HTMLDivElement>(null);
  const pulseSkip = useRef(true);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 480px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  // Soft total pulse when inputs reshape the payment.
  useEffect(() => {
    if (pulseSkip.current) {
      pulseSkip.current = false;
      return;
    }
    if (reduced) return;
    setPulse(false);
    const id = requestAnimationFrame(() => setPulse(true));
    const clear = window.setTimeout(() => setPulse(false), 500);
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(clear);
    };
  }, [total, reduced]);

  // Donut draw-in once into view.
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
  }, [reduced, readyToDraw]);

  if (!subject) return null;
  if (!resolved || !display) {
    return (
      <div className={`cr-classic-payment ${shell} ${className}`} id={id}>
        <p className={`text-sm text-gray-400 ${isPage ? "p-7" : ""}`}>{c.loadingHome}</p>
      </div>
    );
  }

  const r = resolved.result;
  const meta = resolved.meta;
  const program = r.program;
  const price = resolved.price;
  const plans = (subject.financials.plans ?? []).filter((p) => p.available !== false);

  const priceLine = (() => {
    if (resolved.record.plan) return `${resolved.record.plan.name} · ${formatCurrency(price)}`;
    if (subject.priceKind === "list") return formatCurrency(price);
    return fill(c.exampleAt, { price: formatCurrency(price) });
  })();

  const rateTag = resolved.rate.offerApplied
    ? c.rateTagOffer
    : resolved.rate.overridden
      ? c.rateTagOwn
      : fill(resolved.rate.stale ? c.rateTagStale : c.rateTagPlanning, {
          date: formatIsoDate(resolved.rate.asOf, locale),
        });

  const visibleLines = r.lines.filter((l) => !l.missing && !l.excluded && l.monthly > 0);
  const segments = [
    { key: "pi", value: r.monthlyPI, color: COLORS.pi },
    ...visibleLines.map((l) => ({ key: l.key, value: l.monthly, color: GROUP_COLORS[l.group] })),
  ];
  const segTotal = segments.reduce((s, x) => s + x.value, 0) || 1;

  const rateNote = (() => {
    if (program === "cash" || resolved.rate.overridden || resolved.rate.offerApplied) return null;
    const rate = resolved.rate;
    if (rate.match === "term") return fill(c.rateTerm, { term: scenario.termYears, matched: rate.matchedTerm ?? "" });
    if (rate.match === "program")
      return fill(c.rateProgram, {
        program: c.programs[program],
        matchedProgram: rate.matchedProgram ? c.programs[rate.matchedProgram] : "",
        matched: rate.matchedTerm ?? "",
      });
    if (rate.stale)
      return fill(c.rateStale, {
        rate: formatRatePercent(rate.ratePercent ?? 0),
        date: formatIsoDate(rate.asOf, locale),
      });
    return null;
  })();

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
  const setEdit = (patch: Partial<typeof scenario.edits>) => update({ edits: { ...scenario.edits, ...patch } });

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
    `min-w-0 rounded-full px-1.5 py-2.5 text-[12px] [overflow-wrap:anywhere] font-semibold transition-colors ${
      active
        ? "bg-white text-[#1a1a1a] ring-2 ring-[#c9a84c]"
        : "bg-white/80 text-[#1a1a1a] ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
    }`;
  const inputShell =
    "flex items-center rounded-xl bg-white border border-black/10 focus-within:border-[#c9a84c] focus-within:ring-2 focus-within:ring-[#c9a84c]/25";
  const bounds = priceSliderBounds(Math.max(subject.price ?? price, price));

  const costRow = (group: LineGroup, label: string, input: ReactNode, metaKey: string) => {
    const present = r.lines.some((l) => l.group === group);
    const included = !scenario.exclude.includes(group);
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3" key={group}>
        <label className="block min-w-0">
          <span className="flex flex-wrap items-center gap-1.5">
            <FieldLabel>{label}</FieldLabel>
            <StatusBadge meta={meta[metaKey]} c={c} locale={locale} />
          </span>
          <div className={`mt-1.5 ${inputShell}`}>{input}</div>
          {basisText(meta[metaKey], c) && (
            <span className="mt-1 block text-[11px] text-gray-500">{basisText(meta[metaKey], c)}</span>
          )}
          {meta[metaKey]?.source && meta[metaKey]?.status !== "buyer_edited" && (
            <span className="mt-0.5 block text-[10px] text-gray-400">{meta[metaKey]?.source}</span>
          )}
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
      </div>
    );
  };

  const metaKeyFor = (g: LineGroup) => {
    const l = r.lines.find((x) => x.group === g);
    return l?.key ?? g;
  };

  const setRate = (n: number) => update({ rateOverride: Math.min(20, n), offerId: null });
  const setTerm = (y: number) => {
    const termYears = TERM_OPTIONS.find((option) => option === y);
    if (termYears) update({ termYears, offerId: null });
  };
  const offer = resolved.offers.find(({ offer }) => offer.id === scenario.offerId)?.offer ?? resolved.offers[0]?.offer;
  const askOffer = !offer && subject.kind === "showcase" && verifyExternal && verifyHref;
  const rateCard = (active: boolean) =>
    `min-w-0 rounded-xl px-2.5 py-3 text-left transition-colors ${
      active ? "bg-[#c9a84c]/15 ring-2 ring-[#c9a84c]" : "bg-white ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
    }`;
  const rateLabel = "block text-[10px] font-semibold uppercase tracking-wide text-gray-500";
  const pending = Array.from(new Set(r.missing.map((l) => l.label || (l.key === "mi" ? "PMI" : c.groups[l.group]))));
  const shortLabel = (l: PaymentLine) => {
    if (l.key === "mi")
      return (
        <abbr className="no-underline" title={lineLabel(l, c, program)}>
          {program === "fha" ? "MIP" : "PMI"}
        </abbr>
      );
    if (l.key === "tax") return t.propertyTaxes;
    if (l.group === "hoa" && (!l.label || l.key === "hoa:buyer")) return "HOA";
    return lineLabel(l, c, program);
  };
  return (
    <Reveal className={`cr-classic-payment ${shell} ${className}`}>
      <div id={id} className={isPage ? "p-5 md:p-7" : ""} data-testid="payment-estimator">
        {isPage && (
          <>
            {" "}
            <p className="text-[13px] font-semibold text-[#1a1a1a] leading-snug" data-testid="payment-subject">
              {subject.kind === "example" ? c.genericExample : subject.title}
              {subject.location && subject.kind !== "example" ? (
                <span className="font-normal text-gray-500"> · {subject.location}</span>
              ) : null}
            </p>
            <p className="text-[12px] text-gray-500 mb-3" data-testid="payment-price-line">
              {priceLine}
              {!resolved.record.plan && subject.priceHigh && subject.price
                ? ` · ${fill(c.rangeLabel, { low: formatCurrency(subject.price), high: formatCurrency(subject.priceHigh) })}`
                : ""}
            </p>
          </>
        )}
        <h3 className="cr-payment-card-title mb-2" data-testid="payment-label">
          {r.isSubtotal ? c.subtotal : isPage ? c.housingCost : (title ?? t.estimatePayment)}
        </h3>
        <div className="min-w-0">
          <p
            className={`cr-payment-amount text-[2.35rem] md:text-[2.75rem] leading-none text-[#1a1a1a] ${pulse ? "cr-payment-pulse" : ""}`}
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
              : fill(t.atRateTerm, { rate: formatRatePercent(resolved.rate.used), term: scenario.termYears })}
          </p>
        </div>
        <div className="cr-assume-row mt-3 !flex-wrap" role="group" aria-label={t.assumptionsLabel}>
          {program !== "cash" && (
            <>
              <label className="cr-assume-chip">
                <PercentDraftInput
                  value={resolved.rate.used}
                  onCommit={(n) => {
                    if (n !== resolved.rate.used) setRate(n);
                  }}
                  max={20}
                  decimals={3}
                  className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
                  ariaLabel={c.inputs.rate}
                />
                <span className="cr-assume-chip-label">% {t.assumeRateShort}</span>
              </label>
              <label className="cr-assume-chip">
                <select
                  value={scenario.termYears}
                  onChange={(e) => setTerm(Number(e.target.value))}
                  aria-label={c.inputs.term}
                >
                  {TERM_OPTIONS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <span className="cr-assume-chip-label">{t.yrSuffix}</span>
              </label>
            </>
          )}
          {taxRate !== null && !scenario.exclude.includes("tax") && (
            <label className="cr-assume-chip">
              <PercentDraftInput
                value={taxRate}
                onCommit={(n) => {
                  if (n !== taxRate) setEdit({ taxRatePercent: n });
                }}
                max={10}
                decimals={3}
                className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
                ariaLabel={c.inputs.tax}
                onFocus={() => setActiveKey("tax")}
                onBlur={() => setActiveKey(null)}
              />
              <span className="cr-assume-chip-label">% {t.assumeTaxShort}</span>
            </label>
          )}
          {!scenario.exclude.includes("hoa") && (
            <label className="cr-assume-chip">
              <span className="cr-assume-chip-currency" aria-hidden>
                <DollarMark />
              </span>
              <MoneyDraftInput
                value={hoaValue}
                placeholder="—"
                onCommit={(n) => {
                  if (hoaValue === null || n !== Math.round(hoaValue)) setEdit({ hoaMonthly: n });
                }}
                className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
                ariaLabel={c.inputs.hoa}
                onFocus={() => setActiveKey(metaKeyFor("hoa"))}
                onBlur={() => setActiveKey(null)}
              />
              <span className="cr-assume-chip-label">{t.assumeHoaShort}</span>
            </label>
          )}
        </div>

        {(pending.length > 0 || r.excluded.length > 0) && (
          <div className="mt-2 text-[11px] leading-snug text-gray-600" data-testid="payment-missing">
            {pending.length > 0 && <p>{fill(c.pendingShort, { list: pending.join(", ") })}</p>}
            {r.excluded.length > 0 && (
              <p className="flex items-start gap-1.5">
                <AlertCircle className="mt-[1px] h-3.5 w-3.5 shrink-0" aria-hidden />
                {fill(c.excludedNote, {
                  list: Array.from(new Set(r.excluded.map((l) => c.groups[l.group]))).join(", "),
                })}
              </p>
            )}
          </div>
        )}
        {warnings.map((w) => (
          <p key={w.code} className="mt-1.5 text-[11px] leading-snug text-amber-800">
            {fill(c.warnings[w.code], {
              program: "program" in w ? c.programs[w.program] : "",
              min: "minPercent" in w ? w.minPercent : "",
              year: "year" in w ? w.year : "",
              limit: "limit" in w ? formatCurrency(w.limit) : "",
              down: "downPercent" in w ? w.downPercent : "",
            })}
          </p>
        ))}
        <div ref={donutWrapRef} className="cr-classic-chart mt-6 flex items-center gap-3 sm:gap-5">
          <PaymentDonut
            segments={segments}
            size={isPage ? (narrow ? 108 : 156) : narrow ? 96 : 112}
            activeKey={activeKey}
            onActiveKey={setActiveKey}
            drawn={donutDrawn}
          />
          <ul className="min-w-0 flex-1 space-y-1 text-sm">
            <LegendRow
              segKey="pi"
              color={COLORS.pi}
              label={c.pi}
              amount={r.monthlyPI}
              amountText={formatCurrency(display.pi)}
              share={r.monthlyPI / segTotal}
              activeKey={activeKey}
              onActiveKey={setActiveKey}
            />
            {visibleLines.map((l) => (
              <LegendRow
                key={l.key}
                segKey={l.key}
                color={GROUP_COLORS[l.group]}
                label={shortLabel(l)}
                sub={
                  l.range
                    ? fill(c.rangeNote, { low: formatCurrency(l.range.low), high: formatCurrency(l.range.high) })
                    : undefined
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
          className={`cr-totals-strip mt-6 grid grid-cols-3 rounded-xl border border-black/10 bg-white py-3.5 text-sm ${pulse ? "cr-totals-pulse" : ""}`}
        >
          <div className="min-w-0 px-3">
            <dt className="cr-totals-label">{c.loanAmount}</dt>
            <dd className="cr-totals-value">{formatCurrency(r.loanAmount)}</dd>
          </div>
          <div className="min-w-0 border-l border-black/[0.08] px-3">
            <dt className="cr-totals-label">{t.totalInterest}</dt>
            <dd className="cr-totals-value">{formatCurrency(r.totalInterest)}</dd>
          </div>
          <div className="min-w-0 border-l border-black/[0.08] px-3">
            <dt className="cr-totals-label">{t.payoffDate}</dt>
            <dd className="cr-totals-value">
              {program === "cash"
                ? "—"
                : new Date(state.today.getFullYear() + scenario.termYears, state.today.getMonth()).toLocaleDateString(
                    locale,
                    {
                      month: "short",
                      year: "numeric",
                    },
                  )}
            </dd>
          </div>
        </dl>
      </div>
      <div className={isPage ? "bg-[#f3f1ec] p-5 md:p-7" : "mt-6 border-t border-black/[0.06] pt-6"}>
        <h3 className="font-serif font-medium tracking-tight text-[#1a1a1a] mb-5 text-2xl">{t.loanDetails}</h3>
        {plans.length > 0 && (
          <label className="mb-4 block">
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
          </label>
        )}
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="shrink-0">
              <FieldLabel>{c.inputs.price}</FieldLabel>
            </span>
            <div className="min-w-0 flex-1">
              <RangeSlider
                min={bounds.min}
                max={bounds.max}
                step={PRICE_SLIDER_STEP}
                value={price}
                onChange={(n) => setEdit({ price: Math.round(n / PRICE_DRAG_SNAP) * PRICE_DRAG_SNAP })}
                ariaLabel={c.inputs.price}
                ariaValueText={formatCurrency(price)}
              />
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums">{formatCurrency(price)}</p>
          </div>

          {program !== "cash" && (
            <div className="cr-classic-down flex min-w-0 items-center gap-2.5 sm:gap-3">
              <span className="shrink-0 whitespace-nowrap">
                <FieldLabel>{c.inputs.down}</FieldLabel>
              </span>
              <div className="min-w-0 flex-1">
                <RangeSlider
                  min={0}
                  max={Math.max(DOWN_SLIDER_MAX, Math.ceil(r.downPercent))}
                  step={DOWN_SLIDER_STEP}
                  value={r.downPercent}
                  onChange={(n) => update({ downMode: "percent", downValue: n })}
                  ariaLabel={c.inputs.down}
                  ariaValueText={formatCurrency(r.downPayment) + " · " + formatDownPercent(r.downPercent) + "%"}
                />
              </div>
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold tabular-nums">
                <label className="flex items-center rounded focus-within:ring-1 focus-within:ring-[#c9a84c]">
                  $
                  <MoneyDraftInput
                    grouped
                    max={price}
                    className="cr-inline-amount"
                    value={Math.round(r.downPayment)}
                    ariaLabel={c.inputs.down + " ($)"}
                    onCommit={(n) => {
                      if (n !== Math.round(r.downPayment))
                        update({ downMode: "amount", downValue: Math.min(n, price) });
                    }}
                  />
                </label>
                <label className="flex items-center rounded text-[13px] text-gray-500 focus-within:ring-1 focus-within:ring-[#c9a84c]">
                  <PercentDraftInput
                    className="cr-inline-pct"
                    value={r.downPercent}
                    decimals={1}
                    max={100}
                    ariaLabel={c.inputs.down + " (%)"}
                    onCommit={(n) => {
                      if (n !== Math.round(r.downPercent * 10) / 10) update({ downMode: "percent", downValue: n });
                    }}
                  />
                  %
                </label>
              </div>
            </div>
          )}
          {scenario.program !== "cash" && (
            <div>
              <FieldLabel>{c.inputs.term}</FieldLabel>
              <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TERM_OPTIONS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    className={chip(scenario.termYears === y)}
                    onClick={() => update({ termYears: y, offerId: null })}
                  >
                    {y} {t.yearsWord}
                  </button>
                ))}
              </div>
            </div>
          )}

          {program !== "cash" && (
            <div>
              <FieldLabel>{c.inputs.rate} (%)</FieldLabel>
              <div
                className={`cr-classic-rates mt-1.5 grid gap-2 ${offer || askOffer ? "grid-cols-3" : "grid-cols-2"}`}
              >
                <button
                  type="button"
                  onClick={() => update({ rateOverride: null, offerId: null })}
                  className={rateCard(!resolved.rate.overridden && !resolved.rate.offerApplied)}
                >
                  <span className={rateLabel}>{t.siteRateLabel}</span>
                  <span className="mt-1 block text-base font-bold tabular-nums">
                    {resolved.rate.ratePercent == null ? "—" : formatRatePercent(resolved.rate.ratePercent) + "%"}
                  </span>
                </button>
                <label
                  className={
                    rateCard(resolved.rate.overridden && !resolved.rate.offerApplied) +
                    " focus-within:ring-2 focus-within:ring-[#c9a84c]"
                  }
                >
                  <span className={rateLabel}>{t.enterOwnRate}</span>
                  <span className="mt-1 flex items-center gap-0.5">
                    <PercentDraftInput
                      value={scenario.rateOverride ?? resolved.rate.ratePercent ?? 0}
                      max={20}
                      decimals={3}
                      className="w-full min-w-0 border-0 bg-transparent p-0 text-base font-bold tabular-nums outline-none"
                      onCommit={setRate}
                      ariaLabel={c.inputs.ownRate}
                    />
                    <span className="text-xs text-gray-400">%</span>
                  </span>
                </label>
                {askOffer && (
                  <a
                    href={askOffer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={rateCard(false) + " flex flex-col justify-center"}
                  >
                    <span className={rateLabel}>{t.promoRateLabel}</span>
                    <span className="mt-1 text-sm font-bold text-[#8a6f28]">{c.askBuilderShort} ↗</span>
                  </a>
                )}
                {offer && (
                  <button
                    type="button"
                    className={rateCard(resolved.rate.offerApplied)}
                    onClick={() => update({ offerId: offer.id })}
                  >
                    <span className={rateLabel}>{t.promoRateLabel}</span>
                    <span className="mt-1 block text-base font-bold tabular-nums">
                      {formatRatePercent(offer.noteRatePercent)}%
                    </span>
                  </button>
                )}
              </div>
              <p className="mt-2 text-[11px] leading-snug text-gray-500" data-testid="payment-rate-note">
                {rateNote ?? rateTag}
              </p>
            </div>
          )}
          {resolved.offers.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#c9a84c]/40 bg-[#c9a84c]/[0.06] p-3.5 text-[12px]">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a6f28]">{c.offerTitle}</p>
              {resolved.offers.map(({ offer, schedule }) => {
                const active = scenario.offerId === offer.id;
                return (
                  <div key={offer.id} className="mt-2">
                    <p className="text-gray-700">
                      {fill(c.offerLine, {
                        label: offer.label,
                        rate: formatRatePercent(offer.noteRatePercent),
                        term: offer.termYears,
                        program: offer.program === "any" ? "" : c.programs[offer.program],
                        date: formatIsoDate(offer.expiresAt, locale),
                      })}
                    </p>
                    {offer.points ? <p className="text-gray-500">{fill(c.points, { n: offer.points })}</p> : null}
                    {offer.conditions && <p className="text-gray-500">{offer.conditions}</p>}
                    {active && offer.buydown !== "none" && (
                      <ul className="mt-1.5 space-y-0.5 tabular-nums">
                        {schedule.map((row) => (
                          <li key={row.label}>
                            {c.buydown[row.label]}: {formatCurrency(row.payment)} @ {formatRatePercent(row.ratePercent)}
                            %
                          </li>
                        ))}
                        <li className="text-gray-500">
                          {fill(c.buydownNote, { rate: formatRatePercent(offer.noteRatePercent) })}
                        </li>
                      </ul>
                    )}
                    {active && resolved.standard && (
                      <p className="mt-1 text-gray-600">
                        {fill(c.standardAt, {
                          rate: formatRatePercent(
                            resolved.input.noteRatePercent === offer.noteRatePercent
                              ? (scenario.rateOverride ?? resolved.rate.ratePercent ?? 0)
                              : resolved.input.noteRatePercent,
                          ),
                          amount: formatCurrency(resolved.standard.monthlyTotal),
                        })}
                      </p>
                    )}
                    {offer.disclosure && <p className="mt-1 text-[10px] text-gray-500">{offer.disclosure}</p>}
                    <button
                      type="button"
                      className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.12em] underline decoration-[#c9a84c] underline-offset-4"
                      onClick={() => update({ offerId: active ? null : offer.id })}
                    >
                      {active ? c.removeOffer : c.applyOffer}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <div className="min-w-0">
            <FieldLabel>{c.inputs.program}</FieldLabel>
            <div className="mt-1.5 cr-programs grid grid-cols-2 gap-2" role="radiogroup" aria-label={c.inputs.program}>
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
          </div>
          {r.mipDuration && (
            <p className="mt-1 text-[11px] leading-snug text-gray-500" data-testid="fha-mip-duration">
              {r.mipDuration === "eleven_years" ? c.mipEleven : c.mipTerm}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setAdvanced((a) => !a)}
          aria-expanded={advanced}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6f28] hover:text-[#1a1a1a]"
          data-testid="advanced-toggle"
        >
          {t.editTaxInsHoa}
          <ChevronDown className={`h-4 w-4 transition-transform ${advanced ? "rotate-180" : ""}`} />
        </button>

        {advanced && (
          <div data-testid="advanced-settings">
            <div className="mt-4 grid gap-4">
              {scenario.program === "va" && (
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
                      const active =
                        k === "exempt"
                          ? scenario.vaExempt
                          : !scenario.vaExempt && scenario.vaFirstUse === (k === "first");
                      return (
                        <button key={k} type="button" className={chip(active)} onClick={() => update(patch)}>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {(scenario.program === "fha" || (scenario.program === "va" && !scenario.vaExempt)) && (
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
              {upfront && <p className="text-[11px] text-gray-500">{upfront}</p>}

              <div className="mt-1 grid gap-4 rounded-xl border border-black/5 bg-white p-4">
                {costRow(
                  "tax",
                  c.inputs.tax,
                  <>
                    <PercentDraftInput
                      value={taxRate ?? 0}
                      onCommit={(n) => setEdit({ taxRatePercent: n })}
                      max={10}
                      decimals={3}
                      ariaLabel={c.inputs.tax}
                    />
                    <span className="pr-3 text-sm text-gray-400">%</span>
                  </>,
                  "tax",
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
                    />
                  </>,
                  metaKeyFor("assessment"),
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
                    />
                  </>,
                  "ins",
                )}
                {costRow(
                  "hoa",
                  c.inputs.hoa,
                  <>
                    <span className="pl-3 text-sm text-gray-400">$</span>
                    <MoneyDraftInput
                      value={hoaValue === null ? null : Math.round(hoaValue)}
                      placeholder="—"
                      onCommit={(n) => setEdit({ hoaMonthly: n })}
                      ariaLabel={c.inputs.hoa}
                    />
                  </>,
                  metaKeyFor("hoa"),
                )}
                {miLine &&
                  scenario.program === "conventional" &&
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
                  )}
              </div>
              <p className="text-[11px] text-gray-500">{c.supplemental}</p>
              {r.lines.some((l) => l.group === "hoa" && !l.missing) && (
                <p className="text-[11px] text-gray-500">{c.outsideEscrow}</p>
              )}
            </div>
          </div>
        )}
      </div>
      <div className={isPage ? "bg-white px-5 md:px-7 pb-5 md:pb-7 pt-4 space-y-2.5" : "mt-5 space-y-2.5"}>
        {verifyHref && r.missing.length > 0 && (
          <a
            href={verifyHref}
            {...(verifyExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="block text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#1a1a1a] underline decoration-[#c9a84c] underline-offset-4"
          >
            {c.verify}
          </a>
        )}
        <a
          href={paymentContextUrl(
            buyTypeform(subject.kind === "listing" ? "listing" : "calculator"),
            subject.ref,
            resolved,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6f28] hover:underline"
          data-testid="payment-cta"
        >
          {c.ctaBreakdown}
        </a>
        {showPreapproval && (
          <>
            <a
              href={paymentContextUrl(buyTypeform("calculator"), subject.ref, resolved)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center rounded-xl bg-[#1a1a1a] px-6 py-4 text-sm font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#c9a84c]"
            >
              {t.getMyRateCta}
            </a>
            <p className="flex items-center justify-center gap-1.5 text-[12px] text-gray-500">
              <ShieldCheck className="h-3.5 w-3.5 text-[#c9a84c]" />
              {t.noCreditImpact}
            </p>
          </>
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1a1a1a]">
          {showLinkToFull && (
            <Link
              to={`/calculator?${shareQuery}${subject.kind === "example" && scenario.edits.price === undefined ? `&e_price=${Math.round(price)}` : ""}`}
              className="hover:text-[#c9a84c]"
              data-testid="open-full-calculator"
            >
              {c.openFull}
            </Link>
          )}
          {showCompare && subject.kind !== "example" && (
            <Link
              to={`/compare?a=${encodeURIComponent(subject.ref)}`}
              className="hover:text-[#c9a84c]"
              data-testid="compare-link"
            >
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
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 hover:text-[#c9a84c]"
              data-testid="reset-home"
            >
              <RotateCcw className="h-3 w-3" /> {c.reset}
            </button>
          )}
        </div>
        <p className="text-[11px] text-gray-400 leading-relaxed text-center pt-1">{c.disclaimer}</p>
      </div>
    </Reveal>
  );
}
