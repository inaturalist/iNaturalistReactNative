import { MMKV } from "react-native-mmkv";
import { getInstallID } from "sharedHelpers/installData";

const MMKV_ID = "analytics";
const ANALYTICS_CONSENTED = "analyticsConsented";
const ONBOARDING_FLOW_VERSION = "onboardingFlowVersion";

// What analytics remembers about this install. A store of its own because it
// has to survive sign out, which clears the zustand store.
export const store = new MMKV( { id: MMKV_ID } );

// Whether the terms were agreed to on this install's onboarding Welcome step.
// It belongs to the install, not an account: sign out and account switches
// keep it, and only uninstalling clears it. It lets collection begin before
// sign-in; once signed in, the account's prefers_no_tracking decides, and
// sign out leaves that choice in place.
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
