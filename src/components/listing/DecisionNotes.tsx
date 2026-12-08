import type { Listing } from "@/data/listings";
import { buildDecisionNotes } from "@/lib/decisionNotes";
import { Reveal } from "@/components/site/Reveal";
import { useLang } from "@/lib/i18n";

export function DecisionNotes({ listing }: { listing: Listing }) {
  const { t } = useLang();
  const notes = buildDecisionNotes(listing, t);
  if (!notes.length) return null;

  return (
    <Reveal id="decision-notes" className="scroll-mt-40">
      <h2 className="font-serif text-2xl md:text-3xl font-bold mb-3 text-[#1a1a1a]">
        {t.decisionNotesTitle}
      </h2>
      <p className="text-sm text-gray-500 mb-8 max-w-2xl">
        {t.decisionNotesLead}
      </p>
      <dl className="space-y-8 max-w-2xl">
        {notes.map((note) => (
          <div key={note.label} className="border-l border-[#c9a84c]/50 pl-5">
            <dt className="text-[11px] uppercase tracking-widest text-[#c9a84c] font-bold mb-2">
              {note.label}
            </dt>
            <dd className="text-gray-700 leading-relaxed">{note.body}</dd>
          </div>
        ))}
      </dl>
    </Reveal>
  );
}
