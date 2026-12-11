import type { OnboardingCohort } from "sharedHelpers/installData";
import { setOnboardingAnalyticsRun } from "sharedHelpers/installData";
import { logFirebaseEvent, syncFirebaseUserProperties } from "sharedHelpers/tracking";

import type { OnboardingExitSheet, OnboardingStepId } from "./onboardingSteps";
import { getStepPosition } from "./onboardingSteps";

export type SignInMethod = "email" | "apple" | "google";

// One pass through the onboarding steps, from the steps mounting until
// arrival on My Observations. Kept in memory, so relaunching mid-flow starts
// a new run.
const run = {
  active: false,
  finished: false,
};

export const startOnboardingRun = ( cohort: OnboardingCohort ) => {
  run.active = true;
  run.finished = false;
  setOnboardingAnalyticsRun( "onboarding_v2", cohort );
  syncFirebaseUserProperties( );
};

const logScreenView = ( screenId: OnboardingStepId, position: number ) => {
  logFirebaseEvent( "onboarding_screen_view", { screen_id: screenId, position } );
};

export const logOnboardingStepView = ( stepId: OnboardingStepId ) => {
  logScreenView( stepId, getStepPosition( stepId ) );
};

const finishRun = ( outcome: "completed" | "dismissed", lastScreenId: OnboardingStepId ) => {
  if ( run.finished ) return;
  run.finished = true;
  logFirebaseEvent( "onboarding_finish", { outcome, last_screen_id: lastScreenId } );
};

// Confirming either exit sheet ends the run as dismissed, even though the
// flow carries on to sign-up or the location step
export const logExitSheetAnswer = (
  stepId: OnboardingStepId,
  dialog: OnboardingExitSheet,
  choice: "exit" | "cancel",
) => {
  logFirebaseEvent( "onboarding_dialog_result", { dialog, choice } );
  if ( choice === "exit" ) finishRun( "dismissed", stepId );
};

// An existing account signed in partway through onboarding
export const logOnboardingLogin = ( method: SignInMethod ) => {
  if ( !run.active ) return;
  logFirebaseEvent( "login", { method } );
};

// The flow has handed the person to My Observations
export const leaveOnboardingRun = ( ) => {
  run.active = false;
};
