import { useMemo } from "react";
import { exampleSubject } from "@/lib/finance/subjects";
import { PaymentEstimator } from "./PaymentEstimator";
import { usePaymentScenario } from "./usePaymentScenario";

/** Generic, explicitly-labeled example for market and city pages (no property costs). */
export function ExampleEstimator({
  price,
  location,
  title,
}: {
  price: number;
  location?: string;
  title?: string;
}) {
  const subject = useMemo(
    () => exampleSubject(price, { title: location, location }),
    [price, location],
  );
  const state = usePaymentScenario(subject);
  return (
    <PaymentEstimator
      state={state}
      variant="sidebar"
      title={title}
      showLinkToFull
      showPreapproval
    />
  );
}
