import type { OnboardingCohort } from "sharedHelpers/installData";
import { setOnboardingAnalyticsRun } from "sharedHelpers/installData";
import { logFirebaseEvent, syncFirebaseUserProperties } from "sharedHelpers/tracking";

import type { OnboardingStepId } from "./onboardingSteps";
import { getStepPosition } from "./onboardingSteps";

export const startOnboardingRun = ( cohort: OnboardingCohort ) => {
  setOnboardingAnalyticsRun( "onboarding_v2", cohort );
  syncFirebaseUserProperties( );
};

const logScreenView = ( screenId: OnboardingStepId, position: number ) => {
  logFirebaseEvent( "onboarding_screen_view", { screen_id: screenId, position } );
};

export const logOnboardingStepView = ( stepId: OnboardingStepId ) => {
  logScreenView( stepId, getStepPosition( stepId ) );
};
