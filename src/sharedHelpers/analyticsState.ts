import { MMKV } from "react-native-mmkv";
import { getInstallID } from "sharedHelpers/installData";

const MMKV_ID = "analytics";
const ANALYTICS_CONSENTED = "analyticsConsented";
const ONBOARDING_FLOW_VERSION = "onboardingFlowVersion";
const ONBOARDING_COHORT = "onboardingCohort";

// What analytics remembers about this install. A store of its own because it
// has to survive sign out, which clears the zustand store.
export const store = new MMKV( { id: MMKV_ID } );

// Whether the person agreed to the terms on the onboarding Welcome step,
// which is what lets analytics collection begin before sign-in
export function hasAnalyticsConsent( ): boolean {
  return store.getBoolean( ANALYTICS_CONSENTED ) ?? false;
}

export function setAnalyticsConsent( ) {
  store.set( ANALYTICS_CONSENTED, true );
}

export type OnboardingFlowVersion = "onboarding_v1" | "onboarding_v2";
// new_install: onboarding on a fresh install. updated_signed_out: an install
// that finished the old onboarding, sent through the new one signed out
export type OnboardingCohort = "new_install" | "updated_signed_out";

// The onboarding flow this install went through and how it came to it
export function setOnboardingAnalyticsRun(
  flowVersion: OnboardingFlowVersion,
  cohort: OnboardingCohort,
) {
  store.set( ONBOARDING_FLOW_VERSION, flowVersion );
  store.set( ONBOARDING_COHORT, cohort );
}

// An install with no new-flow run on record got the carousel, on this build
// or an earlier one
function getOnboardingFlowVersion( ): OnboardingFlowVersion {
  return store.getString( ONBOARDING_FLOW_VERSION ) === "onboarding_v2"
    ? "onboarding_v2"
    : "onboarding_v1";
}

// Firebase attaches these to every event logged after they're set
export function getAnalyticsUserProperties( ) {
  return {
    installation_id: getInstallID( ),
    flow_version: getOnboardingFlowVersion( ),
    onboarding_cohort: store.getString( ONBOARDING_COHORT ) ?? null,
  };
}
