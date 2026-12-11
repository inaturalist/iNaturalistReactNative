import { MMKV } from "react-native-mmkv";
import { getInstallID } from "sharedHelpers/installData";

const MMKV_ID = "analytics";
const ANALYTICS_CONSENTED = "analyticsConsented";
const ONBOARDING_FLOW_VERSION = "onboardingFlowVersion";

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

// onboarding_v2: the new flow on a fresh install. onboarding_v2_existing: an
// install that finished the old onboarding, sent through the new one signed out
export type OnboardingV2FlowVersion = "onboarding_v2" | "onboarding_v2_existing";
export type OnboardingFlowVersion = "onboarding_v1" | OnboardingV2FlowVersion;

export function setOnboardingFlowVersion( flowVersion: OnboardingV2FlowVersion ) {
  store.set( ONBOARDING_FLOW_VERSION, flowVersion );
}

// An install with no new-flow run on record got the carousel, on this build
// or an earlier one
function getOnboardingFlowVersion( ): OnboardingFlowVersion {
  const flowVersion = store.getString( ONBOARDING_FLOW_VERSION );
  return flowVersion === "onboarding_v2" || flowVersion === "onboarding_v2_existing"
    ? flowVersion
    : "onboarding_v1";
}

// Firebase attaches these to every event logged after they're set
export function getAnalyticsUserProperties( ) {
  return {
    installation_id: getInstallID( ),
    flow_version: getOnboardingFlowVersion( ),
  };
}
