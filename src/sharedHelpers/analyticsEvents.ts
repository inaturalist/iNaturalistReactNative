import type {
  OnboardingExitSheet,
  OnboardingStepId,
} from "components/Onboarding/onboardingSteps";

// Every event logFirebaseEvent sends, with its parameters.
// logFirebaseEvent only accepts what's declared here, so a new event starts
// in this file.
//
// For new events: snake_case names and parameters, a fixed set of string
// values where there is one, yes/no values as YES or NO (1 or 0), and no
// personal data.

export type YesNo = 0 | 1;

export const YES: YesNo = 1;
export const NO: YesNo = 0;

export type SignInMethod = "email" | "apple" | "google";

export type LocationPermissionContext = "onboarding" | "other";

// The first-observation prompt on My Observations isn't an onboarding step,
// but it's the flow's last screen in the tracking spec
export type OnboardingScreenId = OnboardingStepId | "home_first_obs";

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
    screen_id: OnboardingScreenId;
    position: number;
  };
  onboarding_finish: {
    outcome: "completed" | "dismissed";
    last_screen_id: OnboardingScreenId;
  };
  onboarding_dialog_result: {
    dialog: OnboardingExitSheet;
    choice: "exit" | "cancel";
  };
  impact_story_view: {
    story_id: string;
  };

  // Accounts
  sign_up: {
    method: SignInMethod;
  };
  login: {
    method: SignInMethod;
  };

  // Permissions
  location_permission_result: {
    status: "granted" | "denied";
    context: LocationPermissionContext;
    precise?: YesNo;
  };

  // Uploads
  obs_upload_complete: {
    count: number;
    includes_first_obs: YesNo;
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
