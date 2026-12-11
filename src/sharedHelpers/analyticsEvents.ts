import type { OnboardingStepId } from "components/Onboarding/onboardingSteps";

// Every event the app sends to Firebase Analytics, with its parameters.
// logFirebaseEvent only accepts what's declared here, so a new event starts
// in this file.
//
// For new events: snake_case names and parameters, a fixed set of string
// values where there is one, yes/no values as 1 or 0, and no personal data.

interface SuggestionComparisonItem {
  item_id: string;
  item_category: string;
  item_category2: string;
}

interface SuggestionComparisonParams {
  transactionId: string;
  optimisticObservationUuid: string;
  prediction_source: "offline" | "online";
  commonAncestorTaxonId: number | "NA";
  commonAncestorCombinedScore: number | "NA";
  items: SuggestionComparisonItem[];
}

export interface AnalyticsEvents {
  // Onboarding funnel
  onboarding_screen_view: {
    screen_id: OnboardingStepId;
    position: number;
  };
  impact_story_view: {
    story_id: string;
  };

  // The events below predate the conventions above
  ai_camera_shutter_tap: {
    hasLocationPermissions: boolean;
  };
  // The suggestion comparison experiment borrows these built-in GA events:
  // see suggestionComparisonExperiment.ts
  purchase: SuggestionComparisonParams;
  view_item_list: SuggestionComparisonParams;
}

export type AnalyticsEventName = keyof AnalyticsEvents;
