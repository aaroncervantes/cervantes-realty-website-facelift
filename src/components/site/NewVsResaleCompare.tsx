import { Link } from "react-router-dom";
import { CollaborationMark } from "@/components/site/CollaborationMark";
import { CompareHomes } from "@/components/site/payment/CompareHomes";
import { useLang } from "@/lib/i18n";

export function NewVsResaleCompare() {
  const { t } = useLang();
  return (
    <section className="py-4">
      <CollaborationMark className="mb-6" />
      <CompareHomes />
      <h2 className="font-serif text-3xl md:text-4xl mb-6 text-[#1a1a1a]">
        {t.compareTitle}
      </h2>
      <div className="overflow-x-auto border-t border-gray-200">
        <table className="w-full text-left text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="py-4 pr-4 font-serif text-lg font-medium w-[22%]">
                {t.compareTopic}
              </th>
              <th className="py-4 px-4 font-serif text-lg font-medium">
                {t.compareResaleCol}
              </th>
              <th className="py-4 pl-4 font-serif text-lg font-medium">
                {t.compareNewCol}
              </th>
            </tr>
          </thead>
          <tbody>
            {t.compareRows.map((row) => (
              <tr key={row.label} className="border-b border-gray-100 align-top">
                <td className="py-5 pr-4 text-[11px] uppercase tracking-wider text-[#c9a84c] font-bold">
                  {row.label}
                </td>
                <td className="py-5 px-4 text-gray-700 leading-relaxed">
                  {row.resale}
                </td>
                <td className="py-5 pl-4 text-gray-700 leading-relaxed">
                  {row.neu}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-8 text-sm text-gray-500 max-w-2xl">
        {t.compareFoot}{" "}
        <Link to="/buy" className="underline hover:text-[#c9a84c]">
          {t.compareBuyGuide}
        </Link>{" "}
        or{" "}
        <Link to="/new-homes" className="underline hover:text-[#c9a84c]">
          {t.compareBrowseShowcase}
        </Link>
        .
      </p>
    </section>
  );
}
