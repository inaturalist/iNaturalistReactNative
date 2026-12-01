// Scenarios that run on one version only, by ID, with the reason. A V1
// scenario that V2 drops, or does differently on purpose, goes in V1_ONLY;
// V2's version of it, and anything new in V2, gets a new ID in V2_ONLY. Mark
// both in REQUIREMENTS.md
export const V1_ONLY = {
  "R-RESULT-06": "V2 asks for the group instead of listing unconfident matches (R-RESULT-17)",
  "R-RESULT-13": "V2 doesn't list unconfident matches (R-RESULT-18)",
  "R-SAVE-05": "V2 doesn't list unconfident matches, so there's nothing to choose",
  "R-NET-13": "V2 holds the connection until a retry, so Learn more waits (R-NET-16)",
};

export const V2_ONLY = {
  "R-RESULT-17": "V2's version of R-RESULT-06",
  "R-RESULT-18": "V2's version of R-RESULT-13",
  "R-NET-16": "V2's version of R-NET-13",
};
