import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { FlagList } from "@/components/admin/FinancialsEditor";
import { reviewSettings } from "@/lib/finance/review";
import {
  MIGRATION_PENDING_MESSAGE,
  useFinanceSettings,
  useSaveFinanceSettings,
} from "@/lib/finance/store";
import { normalizeFinanceSettings, type FinanceSettings, type PlanningRate } from "@/lib/finance/settings";

const input =
  "w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#c9a84c] focus:ring-1 focus:ring-[#c9a84c]";

function L({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[10px] text-gray-400 mt-0.5">{hint}</span>}
    </label>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </div>
  );
}

const num = (v: string, fallback: number) => (Number.isFinite(Number(v)) && v.trim() !== "" ? Number(v) : fallback);
const today = () => new Date().toISOString().slice(0, 10);

/** Planning rates, benchmarks and loan-program rules shared by every estimate. */
export default function AdminFinanceSettings() {
  const { settings, tableReady, stored, updatedAt, ready } = useFinanceSettings();
  const save = useSaveFinanceSettings();
  const [form, setForm] = useState<FinanceSettings>(settings);
  const [advanced, setAdvanced] = useState("");
  const [advancedError, setAdvancedError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!ready) return;
    setForm(settings);
    setAdvanced(JSON.stringify({ fha: settings.fha, va: settings.va, loanLimits: settings.loanLimits }, null, 2));
  }, [ready, settings]);

  const setRate = (i: number, patch: Partial<PlanningRate>) =>
    setForm((f) => ({ ...f, rates: f.rates.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));

  const onSave = async () => {
    setSaved(false);
    let merged = form;
    try {
      const extra = JSON.parse(advanced || "{}");
      merged = normalizeFinanceSettings({ ...form, ...extra });
      setAdvancedError(null);
    } catch {
      setAdvancedError("Advanced rules are not valid JSON — nothing was saved.");
      return;
    }
    await save.mutateAsync(merged);
    setSaved(true);
  };

  const disabled = ready && !tableReady;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/admin/finance" className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-gray-500 hover:text-[#c9a84c] mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Payment data review
          </Link>
          <h1 className="font-serif text-3xl font-bold">Rates & program rules</h1>
          <p className="text-sm text-gray-500 mt-1">
            {stored ? `Saved ${updatedAt ? new Date(updatedAt).toLocaleString() : ""}` : "Using built-in defaults (nothing saved yet)."}
          </p>
        </div>
        <button type="button" onClick={onSave} disabled={disabled || save.isPending}
          className="inline-flex items-center gap-2 bg-[#1a1a1a] text-white px-5 py-3 text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a84c] disabled:opacity-50">
          <Save className="w-4 h-4" /> {save.isPending ? "Saving…" : "Save settings"}
        </button>
      </div>

      {disabled && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900" data-testid="migration-pending">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {MIGRATION_PENDING_MESSAGE}
        </p>
      )}
      {save.error && <p className="text-sm text-red-600 bg-red-50 px-4 py-3">{(save.error as Error).message}</p>}
      {advancedError && <p className="text-sm text-red-600 bg-red-50 px-4 py-3">{advancedError}</p>}
      {saved && <p className="text-sm text-emerald-700 bg-emerald-50 px-4 py-3">Saved. Public estimates pick this up within a few minutes.</p>}

      <Card title="Flags">
        <FlagList flags={reviewSettings(form, new Date())} />
      </Card>

      <fieldset disabled={disabled} className="space-y-6">
        <Card title="Planning rates">
          <p className="text-xs text-gray-500">
            Shown as “planning rate as of [date]”. After the freshness window it is labeled a dated illustration — never “today’s rate”.
          </p>
          {form.rates.map((r, i) => (
            <div key={i} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
              <L label="Program">
                <select className={input} value={r.program} onChange={(e) => setRate(i, { program: e.target.value as PlanningRate["program"] })}>
                  <option value="conventional">Conventional</option><option value="fha">FHA</option><option value="va">VA</option>
                </select>
              </L>
              <L label="Term"><input className={input} inputMode="numeric" value={r.termYears} onChange={(e) => setRate(i, { termYears: num(e.target.value, 30) })} /></L>
              <L label="Rate %"><input className={input} inputMode="decimal" value={r.ratePercent} onChange={(e) => setRate(i, { ratePercent: num(e.target.value, r.ratePercent) })} /></L>
              <L label="As of"><input type="date" className={input} value={r.asOf} onChange={(e) => setRate(i, { asOf: e.target.value })} /></L>
              <L label="Source"><input className={input} value={r.source} onChange={(e) => setRate(i, { source: e.target.value })} /></L>
              <button type="button" className="text-xs text-red-600 inline-flex items-center gap-1" onClick={() => setForm((f) => ({ ...f, rates: f.rates.filter((_, j) => j !== i) }))}>
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          ))}
          <div className="flex flex-wrap items-end gap-4">
            <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 hover:text-[#c9a84c]"
              onClick={() => setForm((f) => ({ ...f, rates: [...f.rates, { program: "conventional", termYears: 30, ratePercent: 0, asOf: today(), source: "" }] }))}>
              <Plus className="w-3.5 h-3.5" /> Add rate
            </button>
            <div className="w-40">
              <L label="Freshness (days)"><input className={input} inputMode="numeric" value={form.rateFreshnessDays} onChange={(e) => setForm((f) => ({ ...f, rateFreshnessDays: num(e.target.value, 7) }))} /></L>
            </div>
          </div>
        </Card>

        <Card title="Planning benchmarks (used only when a home has no record value)">
          {(["taxBenchmark", "insuranceBenchmark"] as const).map((k) => (
            <div key={k} className="grid grid-cols-2 md:grid-cols-5 gap-2 items-end">
              <L label={k === "taxBenchmark" ? "Property tax % of price" : "Insurance % of price (detached)"}>
                <input className={input} inputMode="decimal" value={form[k].ratePercent} onChange={(e) => setForm((f) => ({ ...f, [k]: { ...f[k], ratePercent: num(e.target.value, f[k].ratePercent) } }))} />
              </L>
              <div className="md:col-span-2"><L label="Source"><input className={input} value={form[k].source} onChange={(e) => setForm((f) => ({ ...f, [k]: { ...f[k], source: e.target.value } }))} /></L></div>
              <L label="Checked"><input type="date" className={input} value={form[k].checkedAt} onChange={(e) => setForm((f) => ({ ...f, [k]: { ...f[k], checkedAt: e.target.value } }))} /></L>
              <label className="flex items-center gap-2 text-xs text-gray-600">
                <input type="checkbox" checked={form[k].sourceConfirmed} onChange={(e) => setForm((f) => ({ ...f, [k]: { ...f[k], sourceConfirmed: e.target.checked } }))} /> Source confirmed
              </label>
            </div>
          ))}
        </Card>

        <Card title="Down-payment defaults">
          <p className="text-xs text-gray-500">Website planning preferences, not lending rules. A buyer’s own choice is kept when the price changes.</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <L label="FHA threshold price ($)"><input className={input} inputMode="decimal" value={form.downPaymentDefaults.fhaThresholdPrice} onChange={(e) => setForm((f) => ({ ...f, downPaymentDefaults: { ...f.downPaymentDefaults, fhaThresholdPrice: num(e.target.value, 700000) } }))} /></L>
            <L label="FHA down %"><input className={input} inputMode="decimal" value={form.downPaymentDefaults.fhaDownPercent} onChange={(e) => setForm((f) => ({ ...f, downPaymentDefaults: { ...f.downPaymentDefaults, fhaDownPercent: num(e.target.value, 3.5) } }))} /></L>
            <L label="Conventional down % above the threshold"><input className={input} inputMode="decimal" value={form.downPaymentDefaults.conventionalDownPercent} onChange={(e) => setForm((f) => ({ ...f, downPaymentDefaults: { ...f.downPaymentDefaults, conventionalDownPercent: num(e.target.value, 5) } }))} /></L>
          </div>
        </Card>

        <Card title="Conventional PMI (planning estimate)">
          <p className="text-xs text-gray-500">Used when loan-to-value is above 80%. Cleared automatically at 20% down. If the table and the flat rate are both empty, PMI shows as pending and is left out of the subtotal.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 items-end">
            <L label="Minimum down %"><input className={input} inputMode="decimal" value={form.conventional.minDownPercent} onChange={(e) => setForm((f) => ({ ...f, conventional: { ...f.conventional, minDownPercent: num(e.target.value, 3) } }))} /></L>
            <L label="Flat PMI annual % (only if the table is empty)" hint="Blank with an empty table = PMI pending">
              <input className={input} inputMode="decimal" value={form.conventional.pmiAnnualPercent ?? ""} onChange={(e) => setForm((f) => ({ ...f, conventional: { ...f.conventional, pmiAnnualPercent: e.target.value.trim() === "" ? null : num(e.target.value, 0) } }))} />
            </L>
            <div className="md:col-span-2"><L label="PMI source"><input className={input} value={form.conventional.pmiSource} onChange={(e) => setForm((f) => ({ ...f, conventional: { ...f.conventional, pmiSource: e.target.value } }))} /></L></div>
          </div>
          {form.conventional.pmiTable.map((row, i) => (
            <div key={i} className="grid grid-cols-3 gap-2 items-end">
              <L label="LTV up to %"><input className={input} inputMode="decimal" value={row.maxLtvPercent} onChange={(e) => setForm((f) => ({ ...f, conventional: { ...f.conventional, pmiTable: f.conventional.pmiTable.map((r, j) => j === i ? { ...r, maxLtvPercent: num(e.target.value, r.maxLtvPercent) } : r) } }))} /></L>
              <L label="Annual PMI %"><input className={input} inputMode="decimal" value={row.annualPercent} onChange={(e) => setForm((f) => ({ ...f, conventional: { ...f.conventional, pmiTable: f.conventional.pmiTable.map((r, j) => j === i ? { ...r, annualPercent: num(e.target.value, r.annualPercent) } : r) } }))} /></L>
              <button type="button" className="text-xs text-red-600" onClick={() => setForm((f) => ({ ...f, conventional: { ...f.conventional, pmiTable: f.conventional.pmiTable.filter((_, j) => j !== i) } }))}>Remove band</button>
            </div>
          ))}
          <button type="button" className="text-xs font-semibold inline-flex items-center gap-1 hover:text-[#c9a84c]"
            onClick={() => setForm((f) => ({ ...f, conventional: { ...f.conventional, pmiTable: [...f.conventional.pmiTable, { maxLtvPercent: 97, annualPercent: 0 }] } }))}>
            <Plus className="w-3.5 h-3.5" /> Add PMI band
          </button>
        </Card>

        <Card title="Advanced: FHA MIP, VA funding fee, loan limits">
          <p className="text-xs text-gray-500">Official tables (HUD ML 2023-05, VA funding fee chart, FHFA/HUD county limits). Edit only when the agency publishes a change.</p>
          <textarea className={input + " font-mono text-xs h-72"} value={advanced} onChange={(e) => setAdvanced(e.target.value)} spellCheck={false} />
        </Card>
      </fieldset>
    </div>
  );
}
