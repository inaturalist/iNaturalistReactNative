import type { OnboardingCohort } from "sharedHelpers/installData";
import { setOnboardingAnalyticsRun } from "sharedHelpers/installData";
import { logFirebaseEvent, syncFirebaseUserProperties } from "sharedHelpers/tracking";

import type { OnboardingExitSheet, OnboardingStepId } from "./onboardingSteps";
import { getStepPosition } from "./onboardingSteps";

// The first-observation prompt on My Observations isn't an onboarding step,
// but it's the flow's last screen in the tracking spec
const HOME_FIRST_OBS = "home_first_obs";
const HOME_FIRST_OBS_POSITION = 12;

type OnboardingScreenId = OnboardingStepId | typeof HOME_FIRST_OBS;
export type SignInMethod = "email" | "apple" | "google";

// One pass through the onboarding steps, from the steps mounting until
// arrival on My Observations. Kept in memory, so relaunching mid-flow starts
// a new run.
const run = {
  active: false,
  finished: false,
  arrivingHome: false,
};

export const startOnboardingRun = ( cohort: OnboardingCohort ) => {
  run.active = true;
  run.finished = false;
  run.arrivingHome = false;
  setOnboardingAnalyticsRun( "onboarding_v2", cohort );
  syncFirebaseUserProperties( );
};

const logScreenView = ( screenId: OnboardingScreenId, position: number ) => {
  logFirebaseEvent( "onboarding_screen_view", { screen_id: screenId, position } );
};

export const logOnboardingStepView = ( stepId: OnboardingStepId ) => {
  logScreenView( stepId, getStepPosition( stepId ) );
};

const finishRun = ( outcome: "completed" | "dismissed", lastScreenId: OnboardingScreenId ) => {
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
  if ( !run.active ) return;
  run.active = false;
  run.arrivingHome = true;
};

// My Observations is showing, just after onboarding. Only an empty one is the
// first-observation prompt that completes the run.
export const arriveHomeAfterOnboarding = ( hasObservations: boolean ) => {
  if ( !run.arrivingHome ) return;
  run.arrivingHome = false;
  if ( hasObservations ) return;
  logScreenView( HOME_FIRST_OBS, HOME_FIRST_OBS_POSITION );
  finishRun( "completed", HOME_FIRST_OBS );
};
