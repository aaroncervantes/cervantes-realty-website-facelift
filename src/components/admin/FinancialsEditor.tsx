import { useMemo, type ReactNode } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/mortgage";
import { formatRatePercent } from "@/lib/finance/rates";
import { reconcileDisplay } from "@/lib/finance/engine";
import { defaultScenario, resolvePayment, type FinanceSubject } from "@/lib/finance/resolve";
import { reviewSubject, type ReviewFlag } from "@/lib/finance/review";
import { MIGRATION_PENDING_MESSAGE, useFinanceSettings } from "@/lib/finance/store";
import type {
  AssessmentInfo,
  AssessmentItem,
  County,
  Coverage,
  DuesInfo,
  DuesItem,
  Fact,
  FactStatus,
  FinancingOffer,
  Frequency,
  LoanProgram,
  CollectionFinancials,
  PlanFinancials,
  PropertyFinancials,
  PropertyType,
  TaxInfo,
} from "@/lib/finance/types";

const input =
  "w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#c9a84c] focus:ring-1 focus:ring-[#c9a84c] disabled:bg-gray-50";

const STATUS_LABEL: Record<FactStatus, string> = {
  verified: "Verified",
  estimated: "Estimated",
  unknown: "Unknown",
  included_elsewhere: "Included elsewhere",
};

const GROUP_LABEL: Record<string, string> = {
  mi: "Mortgage insurance",
  tax: "Property tax",
  assessment: "Assessments",
  insurance: "Insurance",
  hoa: "HOA",
  other: "Other",
};

const newId = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const numOrNull = (v: string) => (v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v));

function L({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[10px] text-gray-400 mt-0.5">{hint}</span>}
    </label>
  );
}

function Box({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h4 className="text-sm font-bold text-[#1a1a1a]">{title}</h4>
        {aside}
      </div>
      {children}
    </div>
  );
}

function StatusSelect({ value, onChange }: { value: FactStatus; onChange: (s: FactStatus) => void }) {
  return (
    <select className={input} value={value} onChange={(e) => onChange(e.target.value as FactStatus)}>
      {(Object.keys(STATUS_LABEL) as FactStatus[]).map((s) => (
        <option key={s} value={s}>{STATUS_LABEL[s]}</option>
      ))}
    </select>
  );
}

function SourceFields<T extends { source?: string; checkedAt?: string; expiresAt?: string }>({
  v,
  set,
  withExpiry = true,
}: {
  v: T;
  set: (patch: Partial<T>) => void;
  withExpiry?: boolean;
}) {
  return (
    <>
      <L label="Source (document / person)">
        <input className={input} value={v.source ?? ""} onChange={(e) => set({ source: e.target.value } as Partial<T>)} placeholder="e.g. HOA estoppel 2026-11" />
      </L>
      <L label="Checked on">
        <input type="date" className={input} value={v.checkedAt ?? ""} onChange={(e) => set({ checkedAt: e.target.value || undefined } as Partial<T>)} />
      </L>
      {withExpiry && (
        <L label="Re-check by">
          <input type="date" className={input} value={v.expiresAt ?? ""} onChange={(e) => set({ expiresAt: e.target.value || undefined } as Partial<T>)} />
        </L>
      )}
    </>
  );
}

function FactRow({
  label,
  fact,
  onChange,
  unit,
  hint,
}: {
  label: string;
  fact: Fact | undefined;
  onChange: (f: Fact | undefined) => void;
  unit: string;
  hint?: string;
}) {
  const f: Fact = fact ?? { value: null, status: "unknown" };
  const set = (patch: Partial<Fact>) => onChange({ ...f, ...patch });
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 items-end">
      <L label={`${label} (${unit})`} hint={hint}>
        <input className={input} inputMode="decimal" value={f.value ?? ""} onChange={(e) => set({ value: numOrNull(e.target.value), status: f.status === "unknown" && e.target.value ? "estimated" : f.status })} />
      </L>
      <L label="Status"><StatusSelect value={f.status} onChange={(status) => set({ status })} /></L>
      <SourceFields v={f} set={set} />
    </div>
  );
}

function CoverageSelect({ value, onChange }: { value: Coverage; onChange: (c: Coverage) => void }) {
  return (
    <select className={input + " max-w-[16rem]"} value={value} onChange={(e) => onChange(e.target.value as Coverage)}>
      <option value="unknown">Unknown — not yet confirmed</option>
      <option value="none">Confirmed none ($0)</option>
      <option value="listed">Listed below</option>
    </select>
  );
}

function DuesEditor({ dues, onChange }: { dues: DuesInfo | undefined; onChange: (d: DuesInfo) => void }) {
  const d: DuesInfo = dues ?? { coverage: "unknown", items: [] };
  const setItem = (i: number, patch: Partial<DuesItem>) =>
    onChange({ ...d, items: d.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  return (
    <div className="space-y-3">
      <CoverageSelect value={d.coverage} onChange={(coverage) => onChange({ ...d, coverage })} />
      {d.coverage === "listed" && (
        <>
          {d.items.map((it, i) => (
            <div key={it.id} className="rounded-lg bg-gray-50 p-3 grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
              <L label="Label"><input className={input} value={it.label} onChange={(e) => setItem(i, { label: e.target.value })} /></L>
              <L label="Kind">
                <select className={input} value={it.kind} onChange={(e) => setItem(i, { kind: e.target.value as DuesItem["kind"] })}>
                  <option value="hoa">HOA</option><option value="master">Master</option><option value="sub">Sub-association</option><option value="other">Other</option>
                </select>
              </L>
              <L label="Amount ($)"><input className={input} inputMode="decimal" value={it.amount ?? ""} onChange={(e) => setItem(i, { amount: numOrNull(e.target.value) })} /></L>
              <L label="Range high ($)" hint="Only for documented ranges"><input className={input} inputMode="decimal" value={it.amountHigh ?? ""} onChange={(e) => setItem(i, { amountHigh: numOrNull(e.target.value) })} /></L>
              <L label="Frequency">
                <select className={input} value={it.frequency} onChange={(e) => setItem(i, { frequency: e.target.value as Frequency })}>
                  <option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="semiannual">Semiannual</option><option value="annual">Annual</option>
                </select>
              </L>
              <L label="Status"><StatusSelect value={it.status} onChange={(status) => setItem(i, { status })} /></L>
              <SourceFields v={it} set={(p) => setItem(i, p)} />
              <label className="flex items-center gap-2 text-xs text-gray-600 md:col-span-2">
                <input type="checkbox" checked={!!it.includesMasterInsurance} onChange={(e) => setItem(i, { includesMasterInsurance: e.target.checked })} />
                Master policy covers the structure (buyer needs HO-6)
              </label>
              <button type="button" className="text-xs text-red-600 inline-flex items-center gap-1 justify-self-end" onClick={() => onChange({ ...d, items: d.items.filter((_, j) => j !== i) })}>
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          ))}
          <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 text-[#1a1a1a] hover:text-[#c9a84c]"
            onClick={() => onChange({ ...d, items: [...d.items, { id: newId("hoa"), label: "HOA", kind: "hoa", amount: null, frequency: "monthly", status: "unknown" }] })}>
            <Plus className="w-3.5 h-3.5" /> Add dues line
          </button>
        </>
      )}
    </div>
  );
}

function AssessmentsEditor({ a, onChange }: { a: AssessmentInfo | undefined; onChange: (a: AssessmentInfo) => void }) {
  const d: AssessmentInfo = a ?? { coverage: "unknown", items: [] };
  const setItem = (i: number, patch: Partial<AssessmentItem>) =>
    onChange({ ...d, items: d.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  return (
    <div className="space-y-3">
      <CoverageSelect value={d.coverage} onChange={(coverage) => onChange({ ...d, coverage })} />
      {d.coverage === "listed" && (
        <>
          {d.items.map((it, i) => (
            <div key={it.id} className="rounded-lg bg-gray-50 p-3 grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
              <L label="Label"><input className={input} value={it.label} onChange={(e) => setItem(i, { label: e.target.value })} /></L>
              <L label="Kind">
                <select className={input} value={it.kind} onChange={(e) => setItem(i, { kind: e.target.value as AssessmentItem["kind"] })}>
                  <option value="mello_roos">Mello-Roos</option><option value="cfd">CFD</option><option value="special">Special assessment</option><option value="other">Other</option>
                </select>
              </L>
              <L label="Annual amount ($)"><input className={input} inputMode="decimal" value={it.annualAmount ?? ""} onChange={(e) => setItem(i, { annualAmount: numOrNull(e.target.value) })} /></L>
              <L label="Status"><StatusSelect value={it.status} onChange={(status) => setItem(i, { status })} /></L>
              <SourceFields v={it} set={(p) => setItem(i, p)} withExpiry={false} />
              <L label="Re-check by"><input type="date" className={input} value={it.expiresAt ?? ""} onChange={(e) => setItem(i, { expiresAt: e.target.value || undefined })} /></L>
              <button type="button" className="text-xs text-red-600 inline-flex items-center gap-1 justify-self-end" onClick={() => onChange({ ...d, items: d.items.filter((_, j) => j !== i) })}>
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          ))}
          <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 text-[#1a1a1a] hover:text-[#c9a84c]"
            onClick={() => onChange({ ...d, items: [...d.items, { id: newId("cfd"), label: "Mello-Roos / CFD", kind: "cfd", annualAmount: null, status: "unknown" }] })}>
            <Plus className="w-3.5 h-3.5" /> Add assessment
          </button>
        </>
      )}
    </div>
  );
}

function TaxEditor({ tax, assessments, onChange }: { tax: TaxInfo | undefined; assessments: AssessmentInfo | undefined; onChange: (t: TaxInfo) => void }) {
  const t: TaxInfo = tax ?? {};
  const mode = t.mode ?? "itemized";
  const ids = assessments?.items ?? [];
  return (
    <div className="space-y-3">
      <L label="Mode" hint="Itemized = ad valorem rate plus each assessment. Combined = one documented figure that already includes some assessments (never stacked).">
        <select className={input + " max-w-[20rem]"} value={mode} onChange={(e) => onChange({ ...t, mode: e.target.value as TaxInfo["mode"] })}>
          <option value="itemized">Itemized</option>
          <option value="combined">Combined (all-in rate or amount)</option>
        </select>
      </L>
      {mode === "itemized" ? (
        <>
          <FactRow label="Ad valorem rate" unit="%" fact={t.adValoremRatePercent} onChange={(f) => onChange({ ...t, adValoremRatePercent: f })} hint="Blank = site planning benchmark (flagged)" />
          <FactRow label="Taxable value" unit="$" fact={t.taxableValue} onChange={(f) => onChange({ ...t, taxableValue: f })} hint="Blank = purchase price (labeled as proxy)" />
        </>
      ) : (
        <>
          <FactRow label="Combined rate" unit="%" fact={t.combinedRatePercent} onChange={(f) => onChange({ ...t, combinedRatePercent: f })} />
          <FactRow label="Combined annual amount" unit="$" fact={t.combinedAnnualAmount} onChange={(f) => onChange({ ...t, combinedAnnualAmount: f })} hint="Use the rate or the amount" />
          {ids.length > 0 && (
            <div className="text-xs text-gray-600 space-y-1">
              <p className="font-semibold">Assessments already inside the combined figure:</p>
              {ids.map((it) => (
                <label key={it.id} className="flex items-center gap-2">
                  <input type="checkbox" checked={(t.combinedIncludes ?? []).includes(it.id)}
                    onChange={(e) => onChange({ ...t, combinedIncludes: e.target.checked ? [...(t.combinedIncludes ?? []), it.id] : (t.combinedIncludes ?? []).filter((x) => x !== it.id) })} />
                  {it.label}
                </label>
              ))}
            </div>
          )}
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={!!t.combinedCoverageConfirmed} onChange={(e) => onChange({ ...t, combinedCoverageConfirmed: e.target.checked })} />
            The source states exactly which assessments are included
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={(assessments?.items ?? []).filter((it) => it.kind === "mello_roos" || it.kind === "cfd").every((it) => (t.combinedIncludes ?? []).includes(it.id)) && (assessments?.items ?? []).some((it) => it.kind === "mello_roos" || it.kind === "cfd")}
              onChange={(e) => {
                const ids = (assessments?.items ?? []).filter((it) => it.kind === "mello_roos" || it.kind === "cfd").map((it) => it.id);
                const kept = (t.combinedIncludes ?? []).filter((id) => !ids.includes(id));
                onChange({ ...t, combinedIncludes: e.target.checked ? [...kept, ...ids] : kept });
              }}
            />
            Property tax estimate includes Mello-Roos
          </label>
        </>
      )}
    </div>
  );
}

function OffersEditor({ offers, onChange }: { offers: FinancingOffer[] | undefined; onChange: (o: FinancingOffer[]) => void }) {
  const list = offers ?? [];
  const setItem = (i: number, patch: Partial<FinancingOffer>) => onChange(list.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  return (
    <div className="space-y-3">
      {list.map((o, i) => (
        <div key={o.id} className="rounded-lg bg-gray-50 p-3 grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
          <L label="Label"><input className={input} value={o.label} onChange={(e) => setItem(i, { label: e.target.value })} /></L>
          <L label="Program">
            <select className={input} value={o.program} onChange={(e) => setItem(i, { program: e.target.value as FinancingOffer["program"] })}>
              <option value="any">Any</option><option value="conventional">Conventional</option><option value="fha">FHA</option><option value="va">VA</option>
            </select>
          </L>
          <L label="Term (yrs)"><input className={input} inputMode="numeric" value={o.termYears} onChange={(e) => setItem(i, { termYears: Number(e.target.value) || 30 })} /></L>
          <L label="Note rate (%)"><input className={input} inputMode="decimal" value={o.noteRatePercent} onChange={(e) => setItem(i, { noteRatePercent: Number(e.target.value) || 0 })} /></L>
          <L label="Buydown">
            <select className={input} value={o.buydown} onChange={(e) => setItem(i, { buydown: e.target.value as FinancingOffer["buydown"] })}>
              <option value="none">None</option><option value="3-2-1">3-2-1</option><option value="2-1">2-1</option><option value="1-0">1-0</option>
            </select>
          </L>
          <L label="Points"><input className={input} inputMode="decimal" value={o.points ?? ""} onChange={(e) => setItem(i, { points: numOrNull(e.target.value) })} /></L>
          <L label="Lender"><input className={input} value={o.lender ?? ""} onChange={(e) => setItem(i, { lender: e.target.value })} /></L>
          <L label="Starts"><input type="date" className={input} value={o.startsAt ?? ""} onChange={(e) => setItem(i, { startsAt: e.target.value || undefined })} /></L>
          <L label="Expires (required)"><input type="date" className={input} value={o.expiresAt} onChange={(e) => setItem(i, { expiresAt: e.target.value })} /></L>
          <L label="Source"><input className={input} value={o.source ?? ""} onChange={(e) => setItem(i, { source: e.target.value })} /></L>
          <div className="md:col-span-2"><L label="Conditions"><input className={input} value={o.conditions ?? ""} onChange={(e) => setItem(i, { conditions: e.target.value })} /></L></div>
          <div className="md:col-span-4"><L label="Disclosure shown to buyers"><input className={input} value={o.disclosure ?? ""} onChange={(e) => setItem(i, { disclosure: e.target.value })} /></L></div>
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={o.approvedForDisplay} onChange={(e) => setItem(i, { approvedForDisplay: e.target.checked })} /> Approved for display
          </label>
          <button type="button" className="text-xs text-red-600 inline-flex items-center gap-1 justify-self-end" onClick={() => onChange(list.filter((_, j) => j !== i))}>
            <Trash2 className="w-3.5 h-3.5" /> Remove
          </button>
        </div>
      ))}
      <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 text-[#1a1a1a] hover:text-[#c9a84c]"
        onClick={() => onChange([...list, { id: newId("offer"), label: "Builder rate", program: "any", termYears: 30, noteRatePercent: 0, buydown: "none", expiresAt: "", approvedForDisplay: false }])}>
        <Plus className="w-3.5 h-3.5" /> Add builder / lender offer
      </button>
    </div>
  );
}

function CollectionsEditor({ collections, onChange }: { collections: CollectionFinancials[] | undefined; onChange: (c: CollectionFinancials[]) => void }) {
  const list = collections ?? [];
  const setItem = (i: number, patch: Partial<CollectionFinancials>) => onChange(list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div className="space-y-3">
      {list.map((c, i) => (
        <div key={c.id} className="rounded-lg bg-gray-50 p-3 space-y-2">
          <L label="Collection or phase name"><input className={input} value={c.name} onChange={(e) => setItem(i, { name: e.target.value })} /></L>
          <p className="text-[11px] text-gray-500">Values here apply to plans in this collection unless the plan overrides them. Leave a group unknown to inherit the community.</p>
          <DuesEditor dues={c.hoa} onChange={(hoa) => setItem(i, { hoa })} />
          <AssessmentsEditor a={c.assessments} onChange={(assessments) => setItem(i, { assessments })} />
          <TaxEditor tax={c.tax} assessments={c.assessments} onChange={(tax) => setItem(i, { tax })} />
          <button type="button" className="text-xs text-red-600 inline-flex items-center gap-1" onClick={() => onChange(list.filter((_, j) => j !== i))}>
            <Trash2 className="w-3.5 h-3.5" /> Remove collection
          </button>
        </div>
      ))}
      <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 hover:text-[#c9a84c]"
        onClick={() => onChange([...list, { id: newId("col"), name: "Collection" }])}>
        <Plus className="w-3.5 h-3.5" /> Add collection or phase
      </button>
    </div>
  );
}

function PlansEditor({ plans, collections, onChange }: { plans: PlanFinancials[] | undefined; collections: CollectionFinancials[] | undefined; onChange: (p: PlanFinancials[]) => void }) {
  const list = plans ?? [];
  const setItem = (i: number, patch: Partial<PlanFinancials>) => onChange(list.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const clearOverrides = (i: number) => {
    const p = list[i];
    const next = { ...p };
    delete next.hoa;
    delete next.assessments;
    delete next.tax;
    delete next.insurance;
    delete next.offers;
    onChange(list.map((row, j) => (j === i ? next : row)));
  };
  return (
    <div className="space-y-3">
      {list.map((p, i) => (
        <div key={p.id} className="rounded-lg bg-gray-50 p-3 space-y-2">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 items-end">
            <L label="Name"><input className={input} value={p.name} onChange={(e) => setItem(i, { name: e.target.value })} /></L>
            <L label="Kind">
              <select className={input} value={p.kind} onChange={(e) => setItem(i, { kind: e.target.value as PlanFinancials["kind"] })}>
                <option value="plan">Floor plan</option><option value="homesite">Homesite</option>
              </select>
            </L>
            <L label="Collection / phase">
              <select className={input} value={p.collectionId ?? ""} onChange={(e) => setItem(i, { collectionId: e.target.value || undefined })}>
                <option value="">Community</option>
                {(collections ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </L>
            <L label="Lot premium ($)"><input className={input} inputMode="decimal" value={p.lotPremium ?? ""} onChange={(e) => setItem(i, { lotPremium: numOrNull(e.target.value) })} /></L>
            <L label="Options ($)"><input className={input} inputMode="decimal" value={p.options ?? ""} onChange={(e) => setItem(i, { options: numOrNull(e.target.value) })} /></L>
            <label className="flex items-center gap-2 text-xs text-gray-600">
              <input type="checkbox" checked={p.available !== false} onChange={(e) => setItem(i, { available: e.target.checked })} /> Available
            </label>
          </div>
          <FactRow label="Base price" unit="$" fact={p.price} onChange={(f) => setItem(i, { price: f ?? { value: null, status: "unknown" } })} />
          <details className="text-xs">
            <summary className="cursor-pointer font-semibold">Plan overrides (blank inherits)</summary>
            <div className="mt-2 space-y-3">
              <DuesEditor dues={p.hoa} onChange={(hoa) => setItem(i, { hoa })} />
              <AssessmentsEditor a={p.assessments} onChange={(assessments) => setItem(i, { assessments })} />
              <TaxEditor tax={p.tax} assessments={p.assessments} onChange={(tax) => setItem(i, { tax })} />
            </div>
          </details>
          <div className="flex gap-4">
            <button type="button" className="text-xs font-semibold hover:text-[#c9a84c]" onClick={() => clearOverrides(i)}>Reset to inherited</button>
            <button type="button" className="text-xs text-red-600 inline-flex items-center gap-1" onClick={() => onChange(list.filter((_, j) => j !== i))}>
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 text-[#1a1a1a] hover:text-[#c9a84c]"
        onClick={() => onChange([...list, { id: newId("plan"), name: "Plan", kind: "plan", price: { value: null, status: "unknown" } }])}>
        <Plus className="w-3.5 h-3.5" /> Add plan / homesite
      </button>
    </div>
  );
}

export function FlagList({ flags }: { flags: ReviewFlag[] }) {
  if (!flags.length) return <p className="text-xs text-emerald-700">No open flags.</p>;
  const tone: Record<ReviewFlag["severity"], string> = {
    missing: "bg-red-50 text-red-700",
    conflict: "bg-orange-50 text-orange-700",
    stale: "bg-amber-50 text-amber-800",
    unverified: "bg-gray-100 text-gray-600",
  };
  return (
    <ul className="space-y-1" data-testid="review-flags">
      {flags.map((f, i) => (
        <li key={i} className="flex items-start gap-2 text-xs">
          <span className={`shrink-0 rounded px-1.5 py-0.5 font-semibold uppercase tracking-wide text-[9px] ${tone[f.severity]}`}>{f.severity}</span>
          <span className="text-gray-700">{f.message}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Per-property financial assumptions with a live preview from the same
 * engine the public site uses. Disabled until the DB column exists.
 */
export function FinancialsEditor({
  value,
  onChange,
  subject,
  snapshot,
  schemaReady,
  allowPlans,
}: {
  value: PropertyFinancials;
  onChange: (v: PropertyFinancials) => void;
  subject: FinanceSubject;
  snapshot?: { hoa?: string; assessments?: string };
  schemaReady: boolean | undefined;
  allowPlans: boolean;
}) {
  const { settings, ready } = useFinanceSettings();
  const today = useMemo(() => new Date(), []);
  const set = (patch: Partial<PropertyFinancials>) => onChange({ ...value, ...patch });
  const flags = useMemo(() => reviewSubject(subject, today, snapshot), [subject, today, snapshot]);
  const preview = useMemo(() => {
    if (!ready || !subject.price) return null;
    const r = resolvePayment(subject, defaultScenario(subject, settings), settings, today);
    return { r, d: reconcileDisplay(r.result) };
  }, [subject, settings, ready, today]);
  const disabled = schemaReady === false;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4" data-testid="financials-editor">
      <div>
        <h3 className="font-serif text-lg font-bold text-[#1a1a1a]">Financial Information</h3>
        <p className="text-xs text-gray-500 mt-1">
          Drives every payment estimate for this home. Unknown values are shown to buyers as “not included · amount pending”, never as $0.
        </p>
      </div>
      {disabled && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900" data-testid="migration-pending">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {MIGRATION_PENDING_MESSAGE}
        </p>
      )}
      <fieldset disabled={disabled} className="space-y-4 disabled:opacity-60">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <L label="Property type">
            <select className={input} value={value.propertyType ?? ""} onChange={(e) => set({ propertyType: (e.target.value || undefined) as PropertyType | undefined })}>
              <option value="">Infer from listing</option>
              <option value="single_family">Single-family</option><option value="townhome">Townhome</option><option value="condo">Condo</option><option value="manufactured">Manufactured</option><option value="other">Other</option>
            </select>
          </L>
          <L label="County (loan limits)">
            <select className={input} value={value.county ?? ""} onChange={(e) => set({ county: (e.target.value || undefined) as County | undefined })}>
              <option value="">Infer from city</option>
              <option value="riverside">Riverside</option><option value="san_bernardino">San Bernardino</option><option value="los_angeles">Los Angeles</option><option value="orange">Orange</option>
            </select>
          </L>
          <L label="Review status">
            <select className={input} value={value.review?.status ?? "needs_review"} onChange={(e) => set({ review: { ...value.review, status: e.target.value as "needs_review", reviewedAt: e.target.value === "reviewed" ? today.toISOString().slice(0, 10) : value.review?.reviewedAt } })}>
              <option value="needs_review">Needs review</option><option value="in_progress">In progress</option><option value="reviewed">Reviewed</option>
            </select>
          </L>
          <L label="Review notes">
            <input className={input} value={value.review?.notes ?? ""} onChange={(e) => set({ review: { status: value.review?.status ?? "needs_review", ...value.review, notes: e.target.value } })} />
          </L>
        </div>

        <Box title="Price used for estimates">
          <FactRow label="Default calculator price" unit="$" fact={value.price} onChange={(price) => set({ price })} hint="Blank = the listed or starting price" />
          <FactRow label="Maximum price" unit="$" fact={value.priceHigh} onChange={(priceHigh) => set({ priceHigh })} hint="Optional published high end" />
        </Box>

        <Box title="HOA dues" aside={allowPlans ? (
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={value.hoaAppliesToAllPlans !== false} onChange={(e) => set({ hoaAppliesToAllPlans: e.target.checked })} /> Same for every plan
          </label>
        ) : undefined}>
          <DuesEditor dues={value.hoa} onChange={(hoa) => set({ hoa })} />
        </Box>

        <Box title="Mello-Roos / CFD / special assessments">
          <AssessmentsEditor a={value.assessments} onChange={(assessments) => set({ assessments })} />
        </Box>

        <Box title="Property tax">
          <TaxEditor tax={value.tax} assessments={value.assessments} onChange={(tax) => set({ tax })} />
        </Box>

        <Box title="Homeowners insurance">
          <div className="space-y-3">
            <L label="Policy type">
              <select className={input + " max-w-[16rem]"} value={value.insurance?.policyType ?? "unknown"} onChange={(e) => set({ insurance: { ...value.insurance, policyType: e.target.value as "ho3" } })}>
                <option value="unknown">Unknown</option><option value="ho3">HO-3 (whole structure)</option><option value="ho6">HO-6 (walls-in)</option>
              </select>
            </L>
            <FactRow label="Annual quote" unit="$" fact={value.insurance?.annualAmount} onChange={(annualAmount) => set({ insurance: { ...value.insurance, annualAmount } })} />
            <FactRow label="Annual rate" unit="% of price" fact={value.insurance?.annualRatePercent} onChange={(annualRatePercent) => set({ insurance: { ...value.insurance, annualRatePercent } })} hint="Used only when no quote" />
          </div>
        </Box>

        <Box title="Default financing shown first">
          <div className="grid grid-cols-3 gap-3">
            <L label="Program">
              <select className={input} value={value.defaults?.program ?? ""} onChange={(e) => set({ defaults: { ...value.defaults, program: (e.target.value || undefined) as LoanProgram | undefined } })}>
                <option value="">Price-based default (FHA 3.5% at or below $700,000, otherwise conventional 5%)</option><option value="conventional">Conventional</option><option value="fha">FHA</option><option value="va">VA</option><option value="cash">Cash</option>
              </select>
            </L>
            <L label="Down (%)" hint="Blank uses the price-based default"><input className={input} inputMode="decimal" value={value.defaults?.downPercent ?? ""} placeholder="Auto" onChange={(e) => set({ defaults: { ...value.defaults, downPercent: numOrNull(e.target.value) ?? undefined } })} /></L>
            <L label="Term (yrs)"><input className={input} inputMode="numeric" value={value.defaults?.termYears ?? ""} placeholder="30" onChange={(e) => set({ defaults: { ...value.defaults, termYears: numOrNull(e.target.value) ?? undefined } })} /></L>
          </div>
        </Box>

        <Box title="Builder / lender offers">
          <OffersEditor offers={value.offers} onChange={(offers) => set({ offers })} />
        </Box>

        <Box title="Conventional PMI for this property" >
          <FactRow label="PMI rate" unit="% of loan per year" fact={value.pmiRatePercent} onChange={(pmiRatePercent) => set({ pmiRatePercent })} hint="Blank uses the site PMI table. This is an estimate, not a quote." />
        </Box>

        <Box title="Other recurring costs">
          {(value.otherCosts ?? []).map((o, i) => (
            <div key={o.id} className="grid grid-cols-2 md:grid-cols-4 gap-2 items-end mb-2">
              <L label="Label"><input className={input} value={o.label} onChange={(e) => set({ otherCosts: (value.otherCosts ?? []).map((row, j) => j === i ? { ...row, label: e.target.value } : row) })} /></L>
              <L label="Monthly ($)"><input className={input} inputMode="decimal" value={o.monthly ?? ""} onChange={(e) => set({ otherCosts: (value.otherCosts ?? []).map((row, j) => j === i ? { ...row, monthly: numOrNull(e.target.value) } : row) })} /></L>
              <L label="Status"><StatusSelect value={o.status} onChange={(status) => set({ otherCosts: (value.otherCosts ?? []).map((row, j) => j === i ? { ...row, status } : row) })} /></L>
              <button type="button" className="text-xs text-red-600" onClick={() => set({ otherCosts: (value.otherCosts ?? []).filter((_, j) => j !== i) })}>Remove</button>
            </div>
          ))}
          <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 hover:text-[#c9a84c]"
            onClick={() => set({ otherCosts: [...(value.otherCosts ?? []), { id: newId("other"), label: "Other cost", monthly: null, status: "unknown" }] })}>
            <Plus className="w-3.5 h-3.5" /> Add recurring cost
          </button>
        </Box>

        {allowPlans && (
          <Box title="Collections and phases">
            <CollectionsEditor collections={value.collections} onChange={(collections) => set({ collections })} />
          </Box>
        )}

        {allowPlans && (
          <Box title="Plans and homesites">
            <PlansEditor plans={value.plans} collections={value.collections} onChange={(plans) => set({ plans })} />
          </Box>
        )}
      </fieldset>

      <div className="grid md:grid-cols-2 gap-4">
        <Box title="Preview (default scenario)">
          {preview ? (
            <div className="text-sm" data-testid="financials-preview">
              <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                {preview.r.result.isSubtotal ? "Estimated subtotal" : "Estimated housing cost"}
              </p>
              <p className="font-serif text-2xl tabular-nums">{formatCurrency(preview.d.total)}/mo</p>
              <p className="text-xs text-gray-500">
                {Math.round(preview.r.result.downPercent * 10) / 10}% down · {preview.r.result.program} · {preview.r.input.termYears} yr · {formatRatePercent(preview.r.rate.used)}%
              </p>
              <ul className="mt-2 space-y-0.5 text-xs">
                <li className="flex justify-between"><span>Principal & interest</span><span>{formatCurrency(preview.d.pi)}</span></li>
                {preview.r.result.lines.map((l) => (
                  <li key={l.key} className="flex justify-between gap-2">
                    <span>{l.label ?? GROUP_LABEL[l.group] ?? l.key} <span className="text-gray-400">({preview.r.meta[l.key]?.status ?? "—"})</span></span>
                    <span>{l.missing ? "pending" : formatCurrency(preview.d.lines[l.key] ?? l.monthly)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-gray-400">Enter a price to preview.</p>
          )}
        </Box>
        <Box title="Review flags">
          <FlagList flags={flags} />
        </Box>
      </div>
    </div>
  );
}
