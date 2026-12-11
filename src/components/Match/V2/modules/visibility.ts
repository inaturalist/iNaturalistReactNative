import type { MatchV2State } from "components/Match/V2/types";

export const always = ( ) => true;

// The AI named a species or a group
export const isIdentified = ( state: MatchV2State ) => (
  state.kind === "species" || state.kind === "higherRank"
);
