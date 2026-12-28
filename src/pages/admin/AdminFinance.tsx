import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Settings2 } from "lucide-react";
import { FlagList } from "@/components/admin/FinancialsEditor";
import { fromRow, isClosedListing, useAdminListings } from "@/lib/listings";
import { fromShowcaseRow, useAdminShowcaseHomes } from "@/lib/showcaseHomes";
import { listingSubject, showcaseSubject } from "@/lib/finance/subjects";
import { reviewSettings, reviewSubject, type ReviewFlag } from "@/lib/finance/review";
import { MIGRATION_PENDING_MESSAGE, useFinanceSettings, useFinancialsSchema } from "@/lib/finance/store";

interface Row {
  key: string;
  title: string;
  kind: "Listing" | "New homes";
  editHref: string;
  publicHref: string;
  status: string;
  flags: ReviewFlag[];
}

const count = (flags: ReviewFlag[], s: ReviewFlag["severity"]) => flags.filter((f) => f.severity === s).length;

/** Every record's missing / conflicting / stale / unverified payment inputs in one place. */
export default function AdminFinance() {
  const listings = useAdminListings();
  const showcases = useAdminShowcaseHomes();
  const { settings, tableReady, ready } = useFinanceSettings();
  const listingSchema = useFinancialsSchema("listings");
  const showcaseSchema = useFinancialsSchema("showcase_homes");
  const today = useMemo(() => new Date(), []);

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const r of listings.data ?? []) {
      const l = fromRow(r);
      if (isClosedListing(l)) continue;
      out.push({
        key: `l-${r.id}`,
        title: `${l.address}, ${l.cityStateZip}`,
        kind: "Listing",
        editHref: `/admin/listings/${r.id}/edit`,
        publicHref: `/listing/${r.id}`,
        status: l.financials?.review?.status ?? "needs_review",
        flags: reviewSubject(listingSubject(l), today),
      });
    }
    for (const r of showcases.data ?? []) {
      const h = fromShowcaseRow(r);
      out.push({
        key: `s-${r.id}`,
        title: h.title,
        kind: "New homes",
        editHref: `/admin/showcase/${r.id}/edit`,
        publicHref: `/new-homes/${encodeURIComponent(h.slug)}`,
        status: h.financials?.review?.status ?? "needs_review",
        flags: reviewSubject(showcaseSubject(h), today, { hoa: r.hoa, assessments: r.special_assessments }),
      });
    }
    return out;
  }, [listings.data, showcases.data, today]);

  const settingsFlags = useMemo(() => (ready ? reviewSettings(settings, today) : []), [settings, ready, today]);
  const migrationPending = listingSchema.data === false || showcaseSchema.data === false || (ready && !tableReady);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold">Payment data review</h1>
          <p className="text-sm text-gray-500 mt-1">
            What each estimate still needs before it can be called verified. Closed listings are skipped.
          </p>
        </div>
        <Link to="/admin/finance/settings" className="inline-flex items-center gap-2 bg-[#1a1a1a] text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a84c]">
          <Settings2 className="w-4 h-4" /> Rates & program rules
        </Link>
      </div>

      {migrationPending && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900" data-testid="migration-pending">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {MIGRATION_PENDING_MESSAGE}
        </p>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold mb-3">Site-wide settings</h2>
        <FlagList flags={settingsFlags} />
      </div>

      <div className="space-y-3" data-testid="finance-review-rows">
        {(listings.isLoading || showcases.isLoading) && <p className="text-sm text-gray-400">Loading…</p>}
        {rows.map((r) => (
          <details key={r.key} className="bg-white rounded-2xl border border-gray-200 p-5" open={r.flags.some((f) => f.severity === "missing" || f.severity === "conflict")}>
            <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-3">
              <span>
                <span className="text-[10px] uppercase tracking-wider text-gray-400 mr-2">{r.kind}</span>
                <span className="font-semibold">{r.title}</span>
                <span className="ml-2 text-[10px] uppercase tracking-wider text-gray-500">{r.status.replace("_", " ")}</span>
              </span>
              <span className="flex gap-2 text-[10px] font-semibold uppercase">
                <span className="rounded bg-red-50 text-red-700 px-1.5 py-0.5">{count(r.flags, "missing")} missing</span>
                <span className="rounded bg-orange-50 text-orange-700 px-1.5 py-0.5">{count(r.flags, "conflict")} conflict</span>
                <span className="rounded bg-amber-50 text-amber-800 px-1.5 py-0.5">{count(r.flags, "stale")} stale</span>
                <span className="rounded bg-gray-100 text-gray-600 px-1.5 py-0.5">{count(r.flags, "unverified")} unverified</span>
              </span>
            </summary>
            <div className="mt-4 space-y-3">
              <FlagList flags={r.flags} />
              <div className="flex gap-4 text-xs font-semibold uppercase tracking-wider">
                <Link to={r.editHref} className="hover:text-[#c9a84c]">Edit values →</Link>
                <a href={r.publicHref} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-[#c9a84c]">View public page</a>
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
