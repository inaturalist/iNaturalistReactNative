import type { OnboardingV2FlowVersion } from "sharedHelpers/analyticsState";
import { setOnboardingFlowVersion } from "sharedHelpers/analyticsState";
import { logFirebaseEvent, syncFirebaseUserProperties } from "sharedHelpers/tracking";

import type { OnboardingStepId } from "./onboardingSteps";
import { getStepPosition } from "./onboardingSteps";

export const startOnboardingRun = ( flowVersion: OnboardingV2FlowVersion ) => {
  setOnboardingFlowVersion( flowVersion );
  syncFirebaseUserProperties( );
};

export const logOnboardingStepView = ( stepId: OnboardingStepId ) => {
  logFirebaseEvent( "onboarding_screen_view", {
    screen_id: stepId,
    position: getStepPosition( stepId ),
  } );
};
