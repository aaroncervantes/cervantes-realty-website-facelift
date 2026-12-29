import {
  useEffect,
  useRef,
  useState,
  type FocusEventHandler,
} from "react";
import {
  formatCurrency,
  formatCurrencyAmount,
  formatPercentDraft,
  formatWholeNumber,
  parseNumericDraft,
} from "@/lib/mortgage";

export type SegmentKey = string;

export const PRICE_SLIDER_MIN = 100_000;
export const PRICE_SLIDER_MAX = 2_500_000;
/** Step of 1 keeps listing prices such as $429,999; drags snap to $1,000. */
export const PRICE_SLIDER_STEP = 1;
export const PRICE_DRAG_SNAP = 1_000;
export const DOWN_SLIDER_MAX = 50;
export const DOWN_SLIDER_STEP = 0.5;

export function priceSliderBounds(startPrice: number) {
  return {
    min: Math.min(PRICE_SLIDER_MIN, Math.max(0, startPrice)),
    max: Math.max(PRICE_SLIDER_MAX, startPrice),
  };
}

export function formatDownPercent(n: number) {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function RangeSlider({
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

export const COLORS = {
  pi: "#1a1a1a",
  tax: "#c9a84c",
  ins: "#a89060",
  hoa: "#8a8780",
  mip: "#5c5a55",
} as const;

export const inputClass =
  "w-full border-0 bg-transparent px-2.5 py-3 text-sm font-semibold outline-none tabular-nums";

/** Single-stroke `$` mark — Manrope/Helvetica glyphs are double-bar at display size. */
export function DollarMark({ className = "" }: { className?: string }) {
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

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="block text-[13px] font-semibold text-[#1a1a1a]">
      {children}
    </span>
  );
}

/** Text draft that commits a whole-dollar amount on blur — no leading-zero fight. */
export function MoneyDraftInput({
  value,
  onCommit,
  className = inputClass,
  ariaLabel,
  onFocus,
  onBlur,
  placeholder,
  grouped = false,
  max = Infinity,
}: {
  /** null = amount unknown; shows the placeholder instead of $0. */
  value: number | null;
  onCommit: (n: number) => void;
  className?: string;
  ariaLabel?: string;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  placeholder?: string;
  grouped?: boolean;
  max?: number;
}) {
  const focused = useRef(false);
  const format = grouped ? formatCurrencyAmount : formatWholeNumber;
  const show = (v: number | null) => (v === null ? "" : format(v));
  const [draft, setDraft] = useState(() => show(value));

  useEffect(() => {
    if (!focused.current) setDraft(show(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={draft}
      onFocus={(e) => {
        focused.current = true;
        setDraft(value === null ? "" : formatWholeNumber(value));
        onFocus?.(e);
      }}
      onChange={(e) => {
        const digits = e.target.value.replace(/[^0-9]/g, "");
        setDraft(digits.replace(/^0+(?=\d)/, ""));
      }}
      onBlur={(e) => {
        focused.current = false;
        if (draft.trim() === "" && value === null) {
          onBlur?.(e);
          return;
        }
        const n = Math.min(max, parseNumericDraft(draft));
        onCommit(n);
        setDraft(format(n));
        onBlur?.(e);
      }}
      className={className}
    />
  );
}

/** Percent draft (optional decimals). Formats on blur. */
export function PercentDraftInput({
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

export function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

/** Eased count-up when the estimated monthly total changes. */
export function usePaymentCountUp(target: number, reduced: boolean) {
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

export function PaymentDonut({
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

export function LegendRow({
  segKey,
  color,
  label,
  amount,
  share,
  activeKey,
  onActiveKey,
  sub,
  amountText,
}: {
  segKey: SegmentKey;
  color: string;
  label: React.ReactNode;
  amount: number;
  sub?: React.ReactNode;
  /** Pre-reconciled display amount (whole dollars). */
  amountText?: string;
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
                {amountText ?? formatCurrency(amount)}
              </p>
            </div>
            {sub && (
              <div className="mt-0.5 text-[11px] leading-snug text-gray-500">
                {sub}
              </div>
            )}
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
