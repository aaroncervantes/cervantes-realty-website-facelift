import type { Listing } from "@/data/listings";
import type { Strings } from "@/lib/i18n";
import { fill } from "@/lib/i18n";

export interface DecisionNote {
  label: string;
  body: string;
}

/** Build buyer notes only from verified listing fields — never invent facts. */
export function buildDecisionNotes(
  listing: Listing,
  t: Strings,
): DecisionNote[] {
  const notes: DecisionNote[] = [];
  const { features, overview, type } = listing;

  if (features.details.neighborhood) {
    notes.push({
      label: t.dnNeighborhood,
      body: fill(t.dnNeighborhoodBody, {
        neighborhood: features.details.neighborhood,
      }),
    });
  }

  if (features.details.architectureStyle) {
    const stories = features.exterior.stories
      ? ` · ${features.exterior.stories}`
      : "";
    notes.push({
      label: t.dnLayout,
      body: fill(t.dnLayoutBody, {
        style: features.details.architectureStyle,
        stories,
      }),
    });
  }

  if (features.exterior.garageSpaces) {
    notes.push({
      label: t.dnParking,
      body: fill(t.dnParkingBody, { value: features.exterior.garageSpaces }),
    });
  }

  if (features.exterior.airConditioning) {
    notes.push({
      label: t.dnClimate,
      body: fill(t.dnClimateBody, {
        value: features.exterior.airConditioning,
      }),
    });
  }

  if (features.exterior.roof) {
    notes.push({
      label: t.dnRoof,
      body: fill(t.dnRoofBody, { value: features.exterior.roof }),
    });
  }

  const featureBits = [
    features.interior.otherFeatures,
    features.exterior.otherFeatures,
  ]
    .filter(Boolean)
    .join(" · ");
  if (featureBits) {
    notes.push({
      label: t.dnFeatures,
      body: fill(t.dnFeaturesBody, { value: featureBits }),
    });
  }

  if (type || overview.propertyType) {
    notes.push({
      label: t.dnPropertyType,
      body: fill(t.dnPropertyTypeBody, {
        value: overview.propertyType || type,
      }),
    });
  }

  if (features.details.viewDescription) {
    notes.push({
      label: t.dnView,
      body: fill(t.dnViewBody, {
        value: features.details.viewDescription,
      }),
    });
  }

  notes.push({
    label: t.dnTaxes,
    body: t.dnTaxesBody,
  });

  return notes;
}
