import { useEffect, useState } from "react";
import type { Listing } from "@/data/listings";
import { buyTypeform } from "@/lib/typeform";
import { agentEmailLink } from "@/lib/site";
import { formatCurrency } from "@/lib/mortgage";
import { fill, useLang } from "@/lib/i18n";
import { reconcileDisplay } from "@/lib/finance/engine";
import { useFinanceCopy } from "@/lib/finance/copy";
import type { PaymentScenarioState } from "@/components/site/payment/usePaymentScenario";
import { useScenarioLine } from "@/components/site/payment/MobileEstimateBar";

export function MobileListingBar({
  listing,
  isClosed,
  payment,
}: {
  listing: Listing;
  isClosed: boolean;
  payment: PaymentScenarioState;
}) {
  const { t } = useLang();
  const { c } = useFinanceCopy();
  const [show, setShow] = useState(false);
  const resolved = payment.resolved;
  const total = resolved ? reconcileDisplay(resolved.result).total : 0;
  const scenarioLine = useScenarioLine(payment);
  // With a live estimate the bar is always on, so the payment is above the fold on mobile.
  const alwaysOn = !isClosed && !!resolved;

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] transition-transform duration-300 ${
        show || alwaysOn ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="min-w-0">
        <p className="font-serif text-lg font-bold leading-none text-[#1a1a1a]">
          {listing.price}
        </p>
        {!isClosed && resolved ? (
          <a
            href="#payment-estimate"
            className="block"
            data-testid="mobile-estimate-bar"
          >
            <span className="block text-[11px] text-[#8a6f28] font-semibold">
              {resolved.result.isSubtotal ? c.subtotal : c.housingCost}:{" "}
              {formatCurrency(total)}/{c.mo}
            </span>
            <span className="block truncate text-[10px] text-gray-500">{scenarioLine}</span>
          </a>
        ) : (
          <p className="text-[11px] text-gray-500 truncate">{listing.address}</p>
        )}
      </div>
      <div className="flex gap-2 shrink-0">
        <a
          href={agentEmailLink(
            fill(t.listingInquirySubject, { address: listing.address }),
            fill(
              isClosed ? t.listingInquiryBodySold : t.listingInquiryBody,
              { address: listing.address },
            ),
          )}
          className="border border-gray-300 px-3 py-3 text-[10px] font-bold uppercase tracking-wider"
        >
          {t.emailBtn}
        </a>
        {isClosed ? (
          <a
            href={buyTypeform("listing")}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#c9a84c] text-white px-4 py-3 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
          >
            {t.likeThis}
          </a>
        ) : (
          <a
            href="#schedule-tour"
            className="bg-[#c9a84c] text-white px-4 py-3 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
          >
            {t.tourBtn}
          </a>
        )}
      </div>
    </div>
  );
}
