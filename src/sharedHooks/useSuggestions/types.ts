// https://github.com/inaturalist/iNaturalistReactNative/pull/3257#issue-3683778984
// With the exception of the enum TopSuggestionType, these are namespaced w/ `UseSuggestions`
// this is annoyingly verbose, but the intent is to obviously separate them from ad hoc
// types defined by the various consumers. Eventually, once the ts migration is further along
// we can define remove those adhoc types and remove the namespace here and/or globalize them

export enum TopSuggestionType {
 TOP_SUGGESTION_NONE = "none",
 TOP_SUGGESTION_HUMAN = "human",
 TOP_SUGGESTION_ABOVE_THRESHOLD = "above-threshold",
 TOP_SUGGESTION_COMMON_ANCESTOR = "common-ancestor",
 TOP_SUGGESTION_NOT_CONFIDENT = "not-confident",
}

export interface UseSuggestionsOnlineSuggestion {
  combined_score: number;
  vision_score: number;
  taxon: {
    id: number;
    name: string;
  };
}

// The online common ancestor has no vision score. The API sends only `score`,
// which onlineSuggestions copies into combined_score
export interface UseSuggestionsOnlineCommonAncestor {
  combined_score: number;
  taxon: {
    id: number;
    name: string;
  };
}

export interface UseSuggestionsOfflineSuggestion {
  combined_score: number;
  taxon: {
    id: number;
    name: string;
    rank_level: number;
    iconic_taxon_name?: string;
  };
}

// A common ancestor can be the top suggestion
export type UseSuggestionsSuggestion =
    UseSuggestionsOnlineSuggestion
    | UseSuggestionsOnlineCommonAncestor
    | UseSuggestionsOfflineSuggestion;

export interface ScoreImageFile {
  uri: string;
  name: string;
  type: string;
}
