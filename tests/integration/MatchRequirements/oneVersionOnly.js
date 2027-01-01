// Scenarios that run on one version only, by ID, with the reason. A V1
// scenario that V2 drops, or does differently on purpose, goes in V1_ONLY;
// V2's version of it, and anything new in V2, gets a new ID in V2_ONLY
export const V1_ONLY = {
  "R-CHOOSE-05": "V2 keeps the group the person picked (R-CHOOSE-06)",
  "R-RESULT-06": "V2 has its own not-confident message (R-RESULT-17)",
  "R-NET-13": "V2 holds the connection until a retry, so Learn more waits (R-NET-16)",
  "R-PHOTO-06": "V2 shows only the observation's photo offline (R-PHOTO-07)",
};

export const V2_ONLY = {
  "R-CHOOSE-06": "V2's version of R-CHOOSE-05",
  "R-RESULT-17": "V2's version of R-RESULT-06",
  "R-NET-16": "V2's version of R-NET-13",
  "R-PHOTO-07": "V2's version of R-PHOTO-06",
};
