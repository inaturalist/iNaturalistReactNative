import type {
  UseSuggestionsOnlineCommonAncestor,
  UseSuggestionsOnlineSuggestion,
} from "./types";

// Keep the first request short so we fall back to offline suggestions quickly,
// but if the user explicitly retries, allow more time to get online suggestions
export const INITIAL_SCORE_IMAGE_TIMEOUT = 5_000;
export const RETRY_SCORE_IMAGE_TIMEOUT = 10_000;

export interface OnlineSuggestionsApiResponse {
  results: UseSuggestionsOnlineSuggestion[];
  common_ancestor?: {
    score: number;
    taxon: UseSuggestionsOnlineCommonAncestor["taxon"];
  };
}

export interface OnlineSuggestionsQueryResponse {
  results: UseSuggestionsOnlineSuggestion[];
  common_ancestor?: UseSuggestionsOnlineCommonAncestor;
}

export const shimApiResponseForCommonAncestor
  = ( apiSuggestions: OnlineSuggestionsApiResponse ): OnlineSuggestionsQueryResponse => {
    // TODO MOB-1081: maybe we can catch this shim earlier?
    // general context: https://github.com/inaturalist/iNaturalistReactNative/blob/505980d3359876a0af383f2ffcc481921f0eb778/src/components/Match/calculateConfidence.ts#L10-L12
    // The API leaves combined_score off the common ancestor and sends `score`
    // instead; copy it over so everything downstream reads combined_score
    const shimmedCommonAncestor = apiSuggestions.common_ancestor
      ? {
        ...apiSuggestions.common_ancestor,
        combined_score: apiSuggestions.common_ancestor.score,
      }
      : undefined;
    return {
      results: apiSuggestions.results,
      common_ancestor: shimmedCommonAncestor,
    };
  };
