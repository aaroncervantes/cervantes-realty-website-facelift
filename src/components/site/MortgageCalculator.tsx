import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEventHandler,
} from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { buyTypeform } from "@/lib/typeform";
import {
  DEFAULT_DOWN_PERCENT,
  DEFAULT_INSURANCE_RATE_PERCENT,
  DEFAULT_RATE,
  DEFAULT_TAX_RATE_PERCENT,
  DEFAULT_TERM_YEARS,
  NEW_HOME_RATE,
  calcMortgage,
  formatCurrency,
  formatCurrencyAmount,
  formatPercentDraft,
  formatWholeNumber,
  parseNumericDraft,
  parsePrice,
} from "@/lib/mortgage";
import { useLang, fill } from "@/lib/i18n";
import { Reveal } from "@/components/site/Reveal";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

type Variant = "page" | "sidebar" | "compact";
type SegmentKey = "pi" | "tax" | "ins" | "hoa" | "mip";

interface MortgageCalculatorProps {
  initialPrice?: number | string;
  initialDownPercent?: number;
  initialRate?: number;
  initialIncludeTaxIns?: boolean;
  /** Annual tax rate as a percent (e.g. 1.1). Resets when community/city context changes. */
  initialTaxRatePercent?: number;
  includeMip?: boolean;
  hoaMonthly?: number;
  variant?: Variant;
  title?: string;
  className?: string;
  showLinkToFull?: boolean;
  showPreapproval?: boolean;
}

const TERM_OPTIONS = [30, 20, 15, 10] as const;

const PRICE_SLIDER_MIN = 100_000;
const PRICE_SLIDER_MAX = 2_500_000;
/** Step of 1 keeps listing prices such as $429,999; drags snap to $1,000. */
const PRICE_SLIDER_STEP = 1;
const PRICE_DRAG_SNAP = 1_000;
const DOWN_SLIDER_MAX = 50;
const DOWN_SLIDER_STEP = 0.5;

function priceSliderBounds(startPrice: number) {
  return {
    min: Math.min(PRICE_SLIDER_MIN, Math.max(0, startPrice)),
    max: Math.max(PRICE_SLIDER_MAX, startPrice),
  };
}

function formatDownPercent(n: number) {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function RangeSlider({
  min,
  max,
  step,
  value,
  onChange,
  ariaLabel,
  ariaValueText,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (n: number) => void;
  ariaLabel: string;
  ariaValueText: string;
}) {
  const clamped = Math.min(max, Math.max(min, value));
  const span = max - min || 1;
  const pct = ((clamped - min) / span) * 100;
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={clamped}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clamped}
      aria-valuetext={ariaValueText}
      className="cr-range"
      style={{ "--cr-range-pct": `${pct}%` } as React.CSSProperties}
    />
  );
}

const COLORS = {
  pi: "#1a1a1a",
  tax: "#c9a84c",
  ins: "#a89060",
  hoa: "#8a8780",
  mip: "#5c5a55",
} as const;

const inputClass =
  "w-full border-0 bg-transparent px-2.5 py-3 text-sm font-semibold outline-none tabular-nums";

/** Single-stroke `$` mark — Manrope/Helvetica glyphs are double-bar at display size. */
function DollarMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 12 20"
      width="0.55em"
      height="0.92em"
      aria-hidden
      focusable="false"
    >
      <path
        d="M6 1.25v17.5M8.85 5.1C8.2 4.05 7.15 3.45 6 3.45c-2 0-3.35 1.05-3.35 2.6 0 1.45 1.05 2.25 3.35 2.95l.55.18c2.55.75 3.95 1.8 3.95 3.75 0 2.2-1.9 3.65-4.4 3.65-1.55 0-2.95-.65-3.8-1.85"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="block text-[13px] font-semibold text-[#1a1a1a]">
      {children}
    </span>
  );
}

/** Text draft that commits a whole-dollar amount on blur — no leading-zero fight. */
function MoneyDraftInput({
  value,
  onCommit,
  className = inputClass,
  ariaLabel,
  onFocus,
  onBlur,
}: {
  value: number;
  onCommit: (n: number) => void;
  className?: string;
  ariaLabel?: string;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
}) {
  const focused = useRef(false);
  const [draft, setDraft] = useState(() => formatWholeNumber(value));

  useEffect(() => {
    if (!focused.current) setDraft(formatWholeNumber(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={ariaLabel}
      value={draft}
      onFocus={(e) => {
        focused.current = true;
        setDraft(formatWholeNumber(value));
        onFocus?.(e);
      }}
      onChange={(e) => {
        const digits = e.target.value.replace(/[^0-9]/g, "");
        setDraft(digits.replace(/^0+(?=\d)/, ""));
      }}
      onBlur={(e) => {
        focused.current = false;
        const n = parseNumericDraft(draft);
        onCommit(n);
        setDraft(formatWholeNumber(n));
        onBlur?.(e);
      }}
      className={className}
    />
  );
}

/** Percent draft (optional decimals). Formats on blur. */
function PercentDraftInput({
  value,
  onCommit,
  max = 100,
  decimals = 2,
  className = inputClass,
  ariaLabel,
  onFocus,
  onBlur,
}: {
  value: number;
  onCommit: (n: number) => void;
  max?: number;
  decimals?: number;
  className?: string;
  ariaLabel?: string;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
}) {
  const focused = useRef(false);
  const [draft, setDraft] = useState(() =>
    formatPercentDraft(value, decimals),
  );

  useEffect(() => {
    if (!focused.current) setDraft(formatPercentDraft(value, decimals));
  }, [value, decimals]);

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      aria-label={ariaLabel}
      value={draft}
      onFocus={(e) => {
        focused.current = true;
        setDraft(formatPercentDraft(value, decimals));
        onFocus?.(e);
      }}
      onChange={(e) => {
        let raw = e.target.value.replace(/[^0-9.]/g, "");
        const firstDot = raw.indexOf(".");
        if (firstDot !== -1) {
          raw =
            raw.slice(0, firstDot + 1) +
            raw.slice(firstDot + 1).replace(/\./g, "");
        }
        if (raw.startsWith(".")) raw = `0${raw}`;
        // Keep a single leading zero only before a decimal (0.64), else strip.
        if (/^0\d/.test(raw) && !raw.startsWith("0.")) {
          raw = raw.replace(/^0+/, "");
        }
        setDraft(raw);
      }}
      onBlur={(e) => {
        focused.current = false;
        const n = Math.min(max, Math.max(0, parseNumericDraft(draft)));
        const rounded =
          Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
        onCommit(rounded);
        setDraft(formatPercentDraft(rounded, decimals));
        onBlur?.(e);
      }}
      className={className}
    />
  );
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

/** Eased count-up when the estimated monthly total changes. */
function usePaymentCountUp(target: number, reduced: boolean) {
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);
  const first = useRef(true);

  useEffect(() => {
    if (reduced || first.current) {
      first.current = false;
      displayRef.current = target;
      setDisplay(target);
      return;
    }
    const from = displayRef.current;
    const to = target;
    if (Math.abs(from - to) < 0.5) {
      displayRef.current = to;
      setDisplay(to);
      return;
    }
    const duration = 620;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const next = from + (to - from) * easeOutCubic(t);
      displayRef.current = next;
      setDisplay(next);
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        displayRef.current = to;
        setDisplay(to);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);

  return display;
}

function PaymentDonut({
  segments,
  size = 160,
  activeKey,
  onActiveKey,
  drawn,
}: {
  segments: { value: number; color: string; key: SegmentKey }[];
  size?: number;
  activeKey: SegmentKey | null;
  onActiveKey: (key: SegmentKey | null) => void;
  drawn: boolean;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 40;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const visible = segments.filter((s) => s.value > 0);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="shrink-0 -rotate-90 touch-manipulation"
      aria-hidden
    >
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke="#efebe4"
        strokeWidth="16"
      />
      {visible.map((s, i) => {
        const len = (s.value / total) * c;
        const isActive = activeKey === s.key;
        const dimmed = activeKey !== null && !isActive;
        const el = (
          <circle
            key={s.key}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={isActive ? 18 : 16}
            strokeDasharray={drawn ? `${len} ${c - len}` : `0 ${c}`}
            strokeDashoffset={-offset}
            strokeOpacity={dimmed ? 0.28 : 1}
            className="cr-donut-arc cursor-pointer"
            style={{ transitionDelay: drawn ? `${i * 70}ms` : "0ms" }}
            onMouseEnter={() => onActiveKey(s.key)}
            onMouseLeave={() => onActiveKey(null)}
            onClick={() =>
              onActiveKey(activeKey === s.key ? null : s.key)
            }
          />
        );
        offset += len;
        return el;
      })}
    </svg>
  );
}

function LegendRow({
  segKey,
  color,
  label,
  amount,
  share,
  activeKey,
  onActiveKey,
}: {
  segKey: SegmentKey;
  color: string;
  label: string;
  amount: number;
  share: number;
  activeKey: SegmentKey | null;
  onActiveKey: (key: SegmentKey | null) => void;
}) {
  const isActive = activeKey === segKey;
  const dimmed = activeKey !== null && !isActive;
  return (
    <li>
      <button
        type="button"
        className={`cr-legend-row w-full rounded-lg px-1.5 py-1.5 text-left ${
          isActive ? "bg-[#c9a84c]/12" : "hover:bg-black/[0.03]"
        } ${dimmed ? "opacity-45" : "opacity-100"}`}
        onMouseEnter={() => onActiveKey(segKey)}
        onMouseLeave={() => onActiveKey(null)}
        onFocus={() => onActiveKey(segKey)}
        onBlur={() => onActiveKey(null)}
        onClick={() =>
          onActiveKey(activeKey === segKey ? null : segKey)
        }
      >
        <div className="flex items-start gap-2.5">
          <i
            className="mt-1 h-3 w-3 shrink-0 rounded-sm"
            style={{ background: color }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <p className="text-[13px] leading-snug text-gray-600 break-words">
                {label}
              </p>
              <p className="text-sm font-bold tabular-nums text-[#1a1a1a] shrink-0">
                {formatCurrency(amount)}
              </p>
            </div>
            <div className="cr-legend-bar mt-1.5" aria-hidden>
              <i
                style={{
                  width: `${Math.max(4, Math.min(100, share * 100))}%`,
                  background: color,
                }}
              />
            </div>
          </div>
        </div>
      </button>
    </li>
  );
}

export function MortgageCalculator({
  initialPrice = 650000,
  initialDownPercent = DEFAULT_DOWN_PERCENT,
  initialRate = DEFAULT_RATE,
  initialIncludeTaxIns = false,
  initialTaxRatePercent = DEFAULT_TAX_RATE_PERCENT,
  includeMip = false,
  hoaMonthly: hoaProp = 0,
  variant = "page",
  title,
  className = "",
  showLinkToFull = false,
  showPreapproval = false,
}: MortgageCalculatorProps) {
  const { t, lang } = useLang();
  const reduced = usePrefersReducedMotion();
  const isPage = variant === "page";
  const isCompact = variant === "compact";
  const isSidebar = variant === "sidebar" || isCompact;

  const startPrice = parsePrice(initialPrice) || 650000;
  const [price, setPrice] = useState(startPrice);
  const [downPercent, setDownPercent] = useState(initialDownPercent);
  const [rate, setRate] = useState(initialRate);
  const [rateMode, setRateMode] = useState<"site" | "own" | "promo">(
    Math.abs(initialRate - NEW_HOME_RATE) < 0.001
      ? "promo"
      : Math.abs(initialRate - DEFAULT_RATE) < 0.001
        ? "site"
        : "own",
  );
  const [termYears, setTermYears] = useState(DEFAULT_TERM_YEARS);
  const [includeTaxIns, setIncludeTaxIns] = useState(
    isPage ? true : initialIncludeTaxIns,
  );
  const [taxRatePercent, setTaxRatePercent] = useState(initialTaxRatePercent);
  const [insuranceRatePercent, setInsuranceRatePercent] = useState(
    DEFAULT_INSURANCE_RATE_PERCENT,
  );
  const [hoaMonthly, setHoaMonthly] = useState(hoaProp);
  // Collapsed by default so payment + CTA show on first paint (NW pattern)
  const [extrasOpen, setExtrasOpen] = useState(
    !isPage && (initialIncludeTaxIns || hoaProp > 0),
  );
  const [activeKey, setActiveKey] = useState<SegmentKey | null>(null);
  const [donutDrawn, setDonutDrawn] = useState(reduced);
  const [pulse, setPulse] = useState(false);
  const [loanShown, setLoanShown] = useState(reduced);
  const [narrow, setNarrow] = useState(false);
  const donutWrapRef = useRef<HTMLDivElement>(null);
  const loanRef = useRef<HTMLDivElement>(null);
  const pulseSkip = useRef(true);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 480px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const donutSize = isSidebar ? (narrow ? 96 : 112) : narrow ? 108 : 156;

  // Refresh community/city tax + HOA defaults when context changes.
  // Fields stay editable; edits persist until the default source changes.
  useEffect(() => {
    setTaxRatePercent(initialTaxRatePercent);
  }, [initialTaxRatePercent]);

  useEffect(() => {
    setHoaMonthly(hoaProp);
  }, [hoaProp]);

  const downPayment = (price * downPercent) / 100;
  const result = useMemo(
    () =>
      calcMortgage({
        price,
        downPayment,
        ratePercent: rate,
        termYears,
        includeTaxIns,
        includeMip,
        hoaMonthly,
        taxRateAnnual: taxRatePercent / 100,
        insuranceRateAnnual: insuranceRatePercent / 100,
      }),
    [
      price,
      downPayment,
      rate,
      termYears,
      includeTaxIns,
      includeMip,
      hoaMonthly,
      taxRatePercent,
      insuranceRatePercent,
    ],
  );

  const showExtras = includeTaxIns || includeMip || hoaMonthly > 0;
  const monthly = showExtras ? result.monthlyTotal : result.monthlyPI;
  const displayMonthly = usePaymentCountUp(monthly, reduced);

  const segments = useMemo(() => {
    const list: { value: number; color: string; key: SegmentKey }[] = [
      { value: result.monthlyPI, color: COLORS.pi, key: "pi" },
    ];
    if (includeTaxIns) {
      list.push({ value: result.monthlyTax, color: COLORS.tax, key: "tax" });
      list.push({ value: result.monthlyIns, color: COLORS.ins, key: "ins" });
    }
    if (includeMip && result.monthlyMip > 0) {
      list.push({ value: result.monthlyMip, color: COLORS.mip, key: "mip" });
    }
    if (hoaMonthly > 0) {
      list.push({ value: result.monthlyHoa, color: COLORS.hoa, key: "hoa" });
    }
    return list;
  }, [result, includeTaxIns, includeMip, hoaMonthly]);

  const segmentTotal = segments.reduce((s, x) => s + x.value, 0) || 1;

  const payoff = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + termYears);
    return d.toLocaleDateString(lang === "es" ? "es-US" : "en-US", {
      month: "short",
      year: "numeric",
    });
  }, [termYears, lang]);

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
  }, [monthly, reduced]);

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
  }, [reduced]);

  // Loan-details field stagger when that section is shown.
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
  }, [reduced]);

  const priceBounds = priceSliderBounds(Math.max(startPrice, price));
  const downLabel = `${formatCurrency(downPayment)} · ${formatDownPercent(downPercent)}%`;

  const pickSite = () => {
    setRateMode("site");
    setRate(DEFAULT_RATE);
  };
  const pickPromo = () => {
    setRateMode("promo");
    setRate(NEW_HOME_RATE);
  };

  const focusSeg = (key: SegmentKey) => () => setActiveKey(key);
  const clearSeg = () => setActiveKey(null);

  const inputShell =
    "flex items-center rounded-xl bg-white border border-black/10 focus-within:border-[#c9a84c] focus-within:ring-2 focus-within:ring-[#c9a84c]/25 transition-[box-shadow,border-color]";

  const shell = isSidebar
    ? "border border-black/5 bg-white p-6 md:p-7"
    : "overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-28px_rgba(26,26,26,0.55)] ring-1 ring-black/5";

  const loanField = (index: number, children: React.ReactNode) => (
    <div
      className={`cr-loan-field ${loanShown ? "cr-loan-field-in" : ""}`}
      style={
        reduced ? undefined : { transitionDelay: `${Math.min(index, 8) * 70}ms` }
      }
    >
      {children}
    </div>
  );

  const legendItems: {
    key: SegmentKey;
    color: string;
    label: string;
    amount: number;
  }[] = [
    {
      key: "pi",
      color: COLORS.pi,
      label: t.principalInterest,
      amount: result.monthlyPI,
    },
  ];
  if (includeTaxIns) {
    legendItems.push(
      {
        key: "tax",
        color: COLORS.tax,
        label: t.propertyTaxes,
        amount: result.monthlyTax,
      },
      {
        key: "ins",
        color: COLORS.ins,
        label: t.homeInsurance,
        amount: result.monthlyIns,
      },
    );
  }
  if (includeMip && result.monthlyMip > 0) {
    legendItems.push({
      key: "mip",
      color: COLORS.mip,
      label: t.mipLabel,
      amount: result.monthlyMip,
    });
  }
  if (hoaMonthly > 0) {
    legendItems.push({
      key: "hoa",
      color: COLORS.hoa,
      label: "HOA",
      amount: result.monthlyHoa,
    });
  }

  const paymentBlock = (
    <div
      className={
        isPage
          ? "p-5 md:p-7 bg-white"
          : "pb-6"
      }
    >
      {!isPage && (
        <h3 className="cr-payment-card-title mb-2">
          {title ?? t.estimatePayment}
        </h3>
      )}
      {/* Page (and untitled sidebar) keep the amount eyebrow; titled cards use the quiet h3 only. */}
      {(isPage || !title) && (
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400 mb-1.5">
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
          {formatCurrencyAmount(displayMonthly)}
        </p>
        <p className="mt-1.5 text-[13px] leading-snug text-gray-500">
          {fill(t.atRateTerm, {
            rate: rate.toFixed(2),
            term: termYears,
          })}
        </p>
      </div>

      {/* Assumptions chip row — wired to calculator state */}
      <div
        className="cr-assume-row mt-3"
        aria-label={t.assumptionsLabel}
      >
        <label className="cr-assume-chip">
          <PercentDraftInput
            value={rate}
            onCommit={(n) => {
              setRateMode("own");
              setRate(Math.min(20, n));
            }}
            max={20}
            decimals={2}
            className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
            ariaLabel={t.interestRate}
          />
          <span className="cr-assume-chip-label">% {t.assumeRateShort}</span>
        </label>
        <label className="cr-assume-chip">
          <select
            value={termYears}
            onChange={(e) => setTermYears(Number(e.target.value))}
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
        <label className="cr-assume-chip">
          <PercentDraftInput
            value={taxRatePercent}
            onCommit={(n) => {
              setIncludeTaxIns(true);
              setTaxRatePercent(n);
            }}
            max={20}
            decimals={2}
            className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
            ariaLabel={t.taxRateAnnualLabel}
            onFocus={focusSeg("tax")}
            onBlur={clearSeg}
          />
          <span className="cr-assume-chip-label">% {t.assumeTaxShort}</span>
        </label>
        <label className="cr-assume-chip">
          <span className="cr-assume-chip-currency" aria-hidden>
            <DollarMark />
          </span>
          <MoneyDraftInput
            value={hoaMonthly}
            onCommit={setHoaMonthly}
            className="border-0 bg-transparent p-0 text-[11px] font-bold tabular-nums outline-none text-left text-[#1a1a1a]"
            ariaLabel={t.hoaMonthlyLabel}
            onFocus={focusSeg("hoa")}
            onBlur={clearSeg}
          />
          <span className="cr-assume-chip-label">{t.assumeHoaShort}</span>
        </label>
      </div>

      <div
        ref={donutWrapRef}
        className="mt-6 flex items-center gap-3 sm:gap-5"
      >
        <PaymentDonut
          segments={segments}
          size={donutSize}
          activeKey={activeKey}
          onActiveKey={setActiveKey}
          drawn={donutDrawn}
        />
        <ul className="min-w-0 flex-1 space-y-1 text-sm">
          {legendItems.map((item) => (
            <LegendRow
              key={item.key}
              segKey={item.key}
              color={item.color}
              label={item.label}
              amount={item.amount}
              share={item.amount / segmentTotal}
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
          <dd className="cr-totals-value">
            {formatCurrency(result.loanAmount)}
          </dd>
        </div>
        <div className="min-w-0 border-l border-black/[0.08] px-3 sm:px-4">
          <dt className="cr-totals-label">{t.totalInterestPaid}</dt>
          <dd className="cr-totals-value">
            {formatCurrency(result.totalInterest)}
          </dd>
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
      className={
        isPage
          ? "bg-[#f3f1ec] p-5 md:p-7"
          : "border-t border-black/[0.06] pt-6"
      }
    >
      <h3
        className={`font-serif font-medium tracking-tight text-[#1a1a1a] mb-5 ${
          isCompact ? "text-xl" : "text-2xl"
        }`}
      >
        {t.loanDetails}
      </h3>

      <div className="grid gap-4">
        {loanField(
          0,
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="shrink-0 whitespace-nowrap">
              <FieldLabel>{t.homePrice}</FieldLabel>
            </span>
            <div className="min-w-0 flex-1">
              <RangeSlider
                min={priceBounds.min}
                max={priceBounds.max}
                step={PRICE_SLIDER_STEP}
                value={price}
                onChange={(n) => {
                  const snapped =
                    Math.round(n / PRICE_DRAG_SNAP) * PRICE_DRAG_SNAP;
                  setPrice(
                    Math.min(
                      priceBounds.max,
                      Math.max(priceBounds.min, snapped),
                    ),
                  );
                }}
                ariaLabel={t.homePrice}
                ariaValueText={formatCurrency(price)}
              />
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-[#1a1a1a]">
              {formatCurrency(price)}
            </p>
          </div>,
        )}

        {loanField(
          1,
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="shrink-0 whitespace-nowrap">
              <FieldLabel>{t.downPaymentLabel}</FieldLabel>
            </span>
            <div className="min-w-0 flex-1">
              <RangeSlider
                min={0}
                max={DOWN_SLIDER_MAX}
                step={DOWN_SLIDER_STEP}
                value={downPercent}
                onChange={(n) => setDownPercent(Math.min(DOWN_SLIDER_MAX, n))}
                ariaLabel={t.downPaymentLabel}
                ariaValueText={downLabel}
              />
            </div>
            <p className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-[#1a1a1a]">
              {formatCurrency(downPayment)}
              <span className="ml-1.5 text-[13px] font-semibold text-gray-500">
                {formatDownPercent(downPercent)}%
              </span>
            </p>
          </div>,
        )}

        {loanField(
          2,
          <div className="block">
            <FieldLabel>{t.loanTerm}</FieldLabel>
            <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TERM_OPTIONS.map((y) => {
                const active = termYears === y;
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setTermYears(y)}
                    className={`rounded-full py-2.5 text-[12px] font-semibold transition-colors ${
                      active
                        ? "bg-white text-[#1a1a1a] ring-2 ring-[#c9a84c]"
                        : "bg-white/80 text-[#1a1a1a] ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                    }`}
                  >
                    {y} {t.yearsWord}
                  </button>
                );
              })}
            </div>
          </div>,
        )}

        {loanField(
          3,
          <div className="block">
            <FieldLabel>{t.interestRate}</FieldLabel>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={pickSite}
                className={`rounded-xl px-2.5 py-3 text-left transition-colors ${
                  rateMode === "site"
                    ? "bg-[#c9a84c]/15 ring-2 ring-[#c9a84c]"
                    : "bg-white ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  {t.siteRateLabel}
                </p>
                <p className="mt-1 text-base font-bold tabular-nums">
                  {DEFAULT_RATE.toFixed(2)}%
                </p>
              </button>
              <button
                type="button"
                onClick={() => setRateMode("own")}
                className={`rounded-xl px-2.5 py-3 text-left transition-colors ${
                  rateMode === "own"
                    ? "bg-[#c9a84c]/15 ring-2 ring-[#c9a84c]"
                    : "bg-white ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  {t.enterOwnRate}
                </p>
                <div className="mt-1 flex items-center gap-0.5">
                  <PercentDraftInput
                    value={rate}
                    onCommit={(n) => {
                      setRateMode("own");
                      setRate(Math.min(20, n));
                    }}
                    max={20}
                    decimals={2}
                    className="w-full border-0 bg-transparent p-0 text-base font-bold tabular-nums outline-none"
                    ariaLabel={t.enterOwnRate}
                  />
                  <span className="text-xs text-gray-400">%</span>
                </div>
              </button>
              <button
                type="button"
                onClick={pickPromo}
                className={`rounded-xl px-2.5 py-3 text-left transition-colors ${
                  rateMode === "promo"
                    ? "bg-[#c9a84c]/15 ring-2 ring-[#c9a84c]"
                    : "bg-white ring-1 ring-black/10 hover:ring-[#c9a84c]/50"
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8a6f28]">
                  {t.promoRateLabel}
                </p>
                <p className="mt-1 text-base font-bold tabular-nums">
                  {NEW_HOME_RATE.toFixed(2)}%
                </p>
              </button>
            </div>
            <p className="mt-2 text-[11px] text-gray-500">
              {fill(t.thirtyYrUpdated, { date: t.rateUpdatedDate })}
            </p>
          </div>,
        )}
      </div>

      <button
        type="button"
        onClick={() => setExtrasOpen((o) => !o)}
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8a6f28] hover:text-[#1a1a1a] transition-colors"
      >
        {t.editTaxInsHoa}
        <ChevronDown
          className={`h-4 w-4 transition-transform ${extrasOpen ? "rotate-180" : ""}`}
        />
      </button>

      {extrasOpen && (
        <div className="mt-3 space-y-3 rounded-xl border border-black/5 bg-white p-4">
          {loanField(
            4,
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTaxIns}
                onChange={(e) => setIncludeTaxIns(e.target.checked)}
                className="cr-check mt-0.5"
              />
              <span className="text-sm text-gray-600 leading-snug">
                {t.addTaxIns}
              </span>
            </label>,
          )}
          {includeTaxIns &&
            loanField(
              5,
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <FieldLabel>{t.taxRateAnnualLabel}</FieldLabel>
                  <div
                    className={`mt-1.5 ${inputShell} ${
                      activeKey === "tax" ? "border-[#c9a84c] ring-2 ring-[#c9a84c]/25" : ""
                    }`}
                  >
                    <PercentDraftInput
                      value={taxRatePercent}
                      onCommit={setTaxRatePercent}
                      max={20}
                      decimals={2}
                      ariaLabel={t.taxRateAnnualLabel}
                      onFocus={focusSeg("tax")}
                      onBlur={clearSeg}
                    />
                    <span className="pr-3 text-sm text-gray-400">%</span>
                  </div>
                </label>
                <label className="block">
                  <FieldLabel>{t.insuranceRateAnnualLabel}</FieldLabel>
                  <div
                    className={`mt-1.5 ${inputShell} ${
                      activeKey === "ins" ? "border-[#c9a84c] ring-2 ring-[#c9a84c]/25" : ""
                    }`}
                  >
                    <PercentDraftInput
                      value={insuranceRatePercent}
                      onCommit={setInsuranceRatePercent}
                      max={20}
                      decimals={2}
                      ariaLabel={t.insuranceRateAnnualLabel}
                      onFocus={focusSeg("ins")}
                      onBlur={clearSeg}
                    />
                    <span className="pr-3 text-sm text-gray-400">%</span>
                  </div>
                </label>
              </div>,
            )}
          {loanField(
            6,
            <label className="block">
              <FieldLabel>{t.hoaMonthlyLabel}</FieldLabel>
              <div
                className={`mt-1.5 ${inputShell} ${
                  activeKey === "hoa" ? "border-[#c9a84c] ring-2 ring-[#c9a84c]/25" : ""
                }`}
              >
                <span className="pl-3.5 text-sm text-gray-400">$</span>
                <MoneyDraftInput
                  value={hoaMonthly}
                  onCommit={setHoaMonthly}
                  ariaLabel={t.hoaMonthlyLabel}
                  onFocus={focusSeg("hoa")}
                  onBlur={clearSeg}
                />
              </div>
            </label>,
          )}
        </div>
      )}
    </div>
  );

  const footer = (
    <div
      className={
        isPage
          ? "bg-white px-5 md:px-7 pb-5 md:pb-7 pt-2 space-y-2.5"
          : "mt-6 space-y-2.5"
      }
    >
      {showPreapproval && (
        <a
          href={buyTypeform("calculator")}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center rounded-xl bg-[#1a1a1a] px-6 py-4 text-sm font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#c9a84c]"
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
          to="/calculator"
          className="block text-center text-[11px] font-bold uppercase tracking-[0.14em] text-[#1a1a1a] hover:text-[#c9a84c] transition-colors"
        >
          {t.openFullCalc}
        </Link>
      )}
      <p className="text-[11px] text-gray-400 leading-relaxed text-center pt-1">
        {t.mortgageDisclaimer}
      </p>
    </div>
  );

  return (
    <Reveal className={`${shell} ${className}`}>
      {paymentBlock}
      {inputs}
      {footer}
    </Reveal>
  );
}
