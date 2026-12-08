import { HUMAN_TAXON_ID } from "appConstants/taxa";

import type { UseSuggestionsSuggestion } from "./types";

export const isHumanTaxon = ( taxon: { id?: number; name?: string } ) => (
  taxon.id === HUMAN_TAXON_ID
  || taxon.name === "Homo"
  || taxon.name === "Homo sapiens"
);

export const humanFilter = ( s: UseSuggestionsSuggestion ) => isHumanTaxon( s.taxon );

// If human is among the suggestions, *only* show human to avoid suggesting a
// photo of a person is not human
export default function isolateHumans( suggestions: UseSuggestionsSuggestion[] ) {
  const humanSuggestion = suggestions.find( humanFilter );

  if ( humanSuggestion ) {
    return [humanSuggestion];
  }
  return suggestions;
}
