// Scenarios Match V2 doesn't meet yet, by ID, with what's missing. Under V2
// these run as `it.failing`, so each one has to keep failing. When a module
// makes one pass, Jest reports it, and the ID comes off this list.
const V2_NOT_YET_MET = {
  "R-RESULT-13": "MOB-2072, shows an unconfident top result as the match",
  "R-RESULT-17": "MOB-2072, shows an unconfident top result as the match",
  "R-NAV-06": "MOB-2072, passes an unconfident top result to ObsEdit",
};

export default V2_NOT_YET_MET;
