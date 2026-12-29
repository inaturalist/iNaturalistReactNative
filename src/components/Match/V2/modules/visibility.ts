import type { MatchV2State } from "components/Match/V2/types";

export const always = ( ) => true;

// The AI named a species or a group
export const isIdentified = ( state: MatchV2State ) => (
  state.kind === "species" || state.kind === "higherRank"
);

// Hidden in no ID, even when the AI had unconfident matches
export const showsOtherMatches = ( state: MatchV2State ) => (
  state.kind !== "noId" && state.otherMatches.length > 0
);

// Open from the start only for a higher-rank match, where the person most
// likely needs to compare
export const otherMatchesStartOpen = ( state: MatchV2State ) => state.kind === "higherRank";

// When it's seen, and the query behind it. Not for humans, whose observations
// aren't verifiable, so every month would be zero
export const showsSeasonality = ( state: MatchV2State ) => (
  isIdentified( state ) && !state.isHuman && !state.isOffline
);
