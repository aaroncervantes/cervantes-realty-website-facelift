import type { FinanceSettings } from "./settings";
import { daysBetween, parseIsoDate } from "./rates";
import { isExpired, type FinanceSubject } from "./resolve";
import type { AssessmentInfo, DuesInfo, Fact } from "./types";

export type FlagSeverity = "missing" | "conflict" | "stale" | "unverified";

export interface ReviewFlag {
  severity: FlagSeverity;
  field: string;
  message: string;
}

/** Facts checked longer ago than this are flagged as stale. */
export const STALE_AFTER_DAYS = 180;

function staleFact(
  f: { checkedAt?: string; expiresAt?: string } | undefined,
  today: Date,
): string | null {
  if (!f) return null;
  if (isExpired(f.expiresAt, today)) return `expired ${f.expiresAt}`;
  const checked = parseIsoDate(f.checkedAt);
  if (checked && daysBetween(checked, today) > STALE_AFTER_DAYS)
    return `last checked ${f.checkedAt}`;
  return null;
}

function factFlags(
  out: ReviewFlag[],
  field: string,
  f: Fact | undefined,
  today: Date,
  missingMessage: string,
): void {
  if (!f || f.status === "unknown" || f.value === null) {
    out.push({ severity: "missing", field, message: missingMessage });
    return;
  }
  if (f.status === "estimated")
    out.push({ severity: "unverified", field, message: `${field} is an estimate${f.source ? ` (${f.source})` : ""}` });
  if (f.status === "verified" && !f.source)
    out.push({ severity: "unverified", field, message: `${field} is marked verified but has no source` });
  const stale = staleFact(f, today);
  if (stale) out.push({ severity: "stale", field, message: `${field}: ${stale}` });
}

/** Dollar figures mentioned in free text, e.g. "~$280–$400+/mo" → [280, 400]. */
export function dollarsInText(text: string | undefined): number[] {
  if (!text) return [];
  const out: number[] = [];
  const re = /\$\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|K)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const n = Number(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function duesFlags(
  out: ReviewFlag[],
  label: string,
  dues: DuesInfo | undefined,
  today: Date,
  snapshotText?: string,
): void {
  if (!dues || dues.coverage === "unknown") {
    out.push({
      severity: "missing",
      field: label,
      message: `${label}: not confirmed — enter dues or mark "None (confirmed)"`,
    });
    return;
  }
  if (dues.coverage === "none") return;
  if (!dues.items.length)
    out.push({ severity: "missing", field: label, message: `${label}: marked as listed but no associations entered` });
  for (const d of dues.items) {
    const name = `${label} · ${d.label}`;
    if (d.status === "unknown" || (d.amount === null && (d.amountHigh ?? null) === null)) {
      out.push({ severity: "missing", field: name, message: `${name}: amount missing` });
      continue;
    }
    if (d.amountHigh != null && d.amount != null && d.amountHigh !== d.amount)
      out.push({ severity: "unverified", field: name, message: `${name}: only a range is known — estimate uses the upper end` });
    if (d.status === "estimated")
      out.push({ severity: "unverified", field: name, message: `${name}: estimate${d.source ? ` (${d.source})` : ""}` });
    if (d.status === "verified" && !d.source)
      out.push({ severity: "unverified", field: name, message: `${name}: verified without a source` });
    const stale = staleFact(d, today);
    if (stale) out.push({ severity: "stale", field: name, message: `${name}: ${stale}` });
  }
  const mentioned = dollarsInText(snapshotText).filter((n) => n < 5000);
  const monthly = dues.items
    .filter((d) => d.frequency === "monthly" && typeof d.amount === "number")
    .reduce((s, d) => s + (d.amount as number), 0);
  if (mentioned.length && monthly > 0) {
    const lo = Math.min(...mentioned);
    const hi = Math.max(...mentioned);
    if (monthly < lo || monthly > hi)
      out.push({
        severity: "conflict",
        field: label,
        message: `${label}: structured dues $${monthly}/mo fall outside the public snapshot text ("${snapshotText}")`,
      });
  }
}

function assessmentFlags(
  out: ReviewFlag[],
  a: AssessmentInfo | undefined,
  today: Date,
  snapshotText?: string,
): void {
  const label = "Mello-Roos / CFD / assessments";
  if (!a || a.coverage === "unknown") {
    out.push({ severity: "missing", field: label, message: `${label}: not confirmed for this parcel` });
    return;
  }
  if (a.coverage === "none") {
    if (snapshotText && /mello|cfd|special tax|assessment/i.test(snapshotText) && !/\bnone\b/i.test(snapshotText))
      out.push({
        severity: "conflict",
        field: label,
        message: `${label}: marked "none" but the public snapshot says "${snapshotText}"`,
      });
    return;
  }
  for (const i of a.items) {
    const name = `${label} · ${i.label}`;
    if (i.status === "unknown" || i.annualAmount === null) {
      out.push({ severity: "missing", field: name, message: `${name}: annual amount missing` });
      continue;
    }
    if (i.status === "estimated") out.push({ severity: "unverified", field: name, message: `${name}: estimate` });
    const stale = staleFact(i, today);
    if (stale) out.push({ severity: "stale", field: name, message: `${name}: ${stale}` });
  }
}

export function reviewSubject(
  subject: FinanceSubject,
  today: Date,
  snapshot: { hoa?: string; assessments?: string } = {},
): ReviewFlag[] {
  const out: ReviewFlag[] = [];
  const f = subject.financials;

  if (subject.kind === "listing") {
    if (!subject.price) out.push({ severity: "missing", field: "Price", message: "List price is missing or unreadable" });
  } else if (subject.kind === "showcase") {
    if (!f.price || f.price.status === "unknown")
      out.push({
        severity: "unverified",
        field: "Price",
        message: `Headline price ($${subject.price?.toLocaleString("en-US") ?? "?"}) is shown as "Example at" — add a dated builder price sheet or plans`,
      });
    else factFlags(out, "Price", f.price, today, "Price missing");
  }

  duesFlags(out, "HOA / association dues", f.hoa, today, snapshot.hoa);
  if ((!f.hoa || f.hoa.coverage === "unknown") && dollarsInText(snapshot.hoa).length)
    out.push({
      severity: "unverified",
      field: "HOA / association dues",
      message: `Public marketing text mentions ${snapshot.hoa} — not loaded into the estimate until a dated source is entered`,
    });
  assessmentFlags(out, f.assessments, today, snapshot.assessments);

  const tax = f.tax;
  if (tax?.mode === "combined") {
    const amt = tax.combinedAnnualAmount;
    const rate = tax.combinedRatePercent;
    const usable = [amt, rate].find((x) => x && x.status !== "unknown" && x.value !== null);
    if (!usable) out.push({ severity: "missing", field: "Property tax", message: "Combined tax mode selected but no rate or amount entered" });
    else factFlags(out, "Property tax (combined)", usable, today, "");
    if (!tax.combinedCoverageConfirmed)
      out.push({
        severity: "conflict",
        field: "Property tax",
        message: "Combined tax figure does not confirm which assessments it includes — risk of double counting",
      });
    const ids = new Set(f.assessments?.items.map((i) => i.id) ?? []);
    for (const inc of tax.combinedIncludes ?? [])
      if (!ids.has(inc))
        out.push({ severity: "conflict", field: "Property tax", message: `Combined tax lists "${inc}" but no such assessment exists` });
  } else if (!tax?.adValoremRatePercent || tax.adValoremRatePercent.status === "unknown") {
    out.push({
      severity: "unverified",
      field: "Property tax",
      message: "Uses the site planning benchmark — enter the parcel's tax rate area rate",
    });
  } else {
    factFlags(out, "Property tax rate", tax.adValoremRatePercent, today, "");
  }

  const ins = f.insurance;
  const attached =
    ins?.policyType === "ho6" || subject.propertyType === "townhome" || subject.propertyType === "condo";
  const hasIns =
    (ins?.annualAmount && ins.annualAmount.status !== "unknown" && ins.annualAmount.value !== null) ||
    (ins?.annualRatePercent && ins.annualRatePercent.status !== "unknown" && ins.annualRatePercent.value !== null) ||
    ins?.annualAmount?.status === "included_elsewhere";
  if (!hasIns)
    out.push(
      attached
        ? { severity: "missing", field: "Insurance", message: "Attached home: HO-6 quote needed (master policy may cover the structure) — insurance is excluded until entered" }
        : { severity: "unverified", field: "Insurance", message: "Uses the site insurance benchmark — add a dollar quote" },
    );

  for (const o of f.offers ?? []) {
    if (isExpired(o.expiresAt, today) || !o.expiresAt)
      out.push({ severity: "stale", field: "Financing offer", message: `"${o.label}" has expired or has no expiry — hidden publicly` });
    else if (!o.approvedForDisplay)
      out.push({ severity: "unverified", field: "Financing offer", message: `"${o.label}" is not approved for display` });
  }

  for (const p of f.plans ?? []) {
    if (p.price.status === "unknown" || p.price.value === null)
      out.push({ severity: "missing", field: `Plan ${p.name}`, message: `Plan "${p.name}": price missing` });
    if (!p.hoa && f.hoaAppliesToAllPlans === false)
      out.push({ severity: "missing", field: `Plan ${p.name}`, message: `Plan "${p.name}": community dues vary by plan but none entered` });
  }

  if (subject.kind === "showcase" && !(f.plans ?? []).length)
    out.push({
      severity: "unverified",
      field: "Plans",
      message: "No plans or homesites entered — buyers see a single example price",
    });

  return out;
}

export function reviewSettings(settings: FinanceSettings, today: Date): ReviewFlag[] {
  const out: ReviewFlag[] = [];
  for (const r of settings.rates) {
    const asOf = parseIsoDate(r.asOf);
    if (!asOf || daysBetween(asOf, today) > settings.rateFreshnessDays)
      out.push({
        severity: "stale",
        field: "Planning rate",
        message: `${r.program} ${r.termYears}-yr ${r.ratePercent}% is dated ${r.asOf} (older than ${settings.rateFreshnessDays} days) — shown as a dated illustration`,
      });
    if (/not recorded/i.test(r.source))
      out.push({ severity: "unverified", field: "Planning rate", message: `${r.program} ${r.termYears}-yr rate has no recorded source` });
  }
  if (!settings.rates.some((r) => r.program === "fha"))
    out.push({ severity: "missing", field: "Planning rate", message: "No FHA planning rate — FHA scenarios borrow the conventional rate with a visible note" });
  if (!settings.rates.some((r) => r.program === "va"))
    out.push({ severity: "missing", field: "Planning rate", message: "No VA planning rate — VA scenarios borrow the conventional rate with a visible note" });
  if (!settings.taxBenchmark.sourceConfirmed)
    out.push({ severity: "unverified", field: "Tax benchmark", message: `Tax benchmark ${settings.taxBenchmark.ratePercent}% needs a confirmed source` });
  if (!settings.insuranceBenchmark.sourceConfirmed)
    out.push({ severity: "unverified", field: "Insurance benchmark", message: `Insurance benchmark ${settings.insuranceBenchmark.ratePercent}% needs a confirmed source` });
  if (settings.conventional.pmiAnnualPercent === null && !settings.conventional.pmiTable.length)
    out.push({ severity: "missing", field: "PMI", message: "No PMI table or flat rate — PMI shows as pending and is excluded under 20% down" });
  else if (/Planning estimate/.test(settings.conventional.pmiSource))
    out.push({ severity: "unverified", field: "PMI", message: "PMI uses the built-in planning table — confirm rates with a lender or replace them" });
  const year = today.getFullYear();
  if (!settings.loanLimits.some((l) => l.year === year))
    out.push({ severity: "stale", field: "Loan limits", message: `No ${year} loan limits entered` });
  return out;
}
