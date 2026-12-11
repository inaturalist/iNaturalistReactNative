import {
  DocumentDirectoryPath,
  readDir,
} from "@dr.pogodin/react-native-fs";
import { MMKV, useMMKVBoolean } from "react-native-mmkv";
import { unlink } from "sharedHelpers/util";
import * as uuid from "uuid";

const MMKV_ID = "install-data";
const INSTALL_ID = "installID";
const ONBOARDING_SHOWN = "onboardingShown";
const ONBOARDING_V2_SHOWN = "onboardingV2Shown";
const ONBOARDING_FLOW_VERSION = "onboardingFlowVersion";
const ONBOARDING_COHORT = "onboardingCohort";
const ANALYTICS_CONSENTED = "analyticsConsented";
export const IS_FRESH_INSTALL = "isFreshInstall";
export const LAST_CRASH_DATA = "LAST_CRASH_DATA";
const ENVIRONMENT_OVERRIDE = "environmentOverride";

// This store is separate from the zustand store b/c it needs to survive sign
// out, i.e these values should remain untill the app is uninstalled
export const store = new MMKV( { id: MMKV_ID } );

// Migrate old MMKV data if it exists. This data is explicitly *not*
// linked to a user
const LEGACY_MMKV_ID = "user-data";
const legacyStore = new MMKV( { id: LEGACY_MMKV_ID } );
if ( legacyStore.getAllKeys().length > 0 ) {
  // Migrate data if present
  legacyStore.getAllKeys().forEach( key => {
    store.set( key, legacyStore.getString( key ) );
  } );
  // Delete the old data on disk so we never have to do this again
  readDir( `${DocumentDirectoryPath}/mmkv` ).then( contents => {
    contents.forEach( item => {
      if ( item.path.match( new RegExp( `/${LEGACY_MMKV_ID}` ) ) ) {
        unlink( item.path );
      }
    } );
  } );
}

// Never reset this on sign out or account switch: the server assigns install-scoped feature
// flags (client_install_*) by it, and a new ID can put this installation in a different group
export function getInstallID( ) {
  const id = store.getString( INSTALL_ID );
  if ( id ) return id;
  const newID: string = uuid.v4( ).toString( );
  store.set( INSTALL_ID, newID );
  store.set( IS_FRESH_INSTALL, true );
  return newID;
}

// Hook to see if this *installation* has seen the onboarding. If the user
// signs out, we don't want them to see the onboarding again. This only gets
// used in a component, so no need to expose any other getters/setters
export function useOnboardingShown() {
  return useMMKVBoolean( ONBOARDING_SHOWN, store );
}

export function useOnboardingV2Shown() {
  return useMMKVBoolean( ONBOARDING_V2_SHOWN, store );
}

export type OnboardingFlowVersion = "onboarding_v1" | "onboarding_v2";
// new_install: onboarding on a fresh install. updated_signed_out: an install
// that finished the old onboarding, sent through the new one signed out
export type OnboardingCohort = "new_install" | "updated_signed_out";

// The onboarding flow this install went through and how it came to it, kept
// for analytics on every later event
export function setOnboardingAnalyticsRun(
  flowVersion: OnboardingFlowVersion,
  cohort: OnboardingCohort,
) {
  store.set( ONBOARDING_FLOW_VERSION, flowVersion );
  store.set( ONBOARDING_COHORT, cohort );
}

// An install with no new-flow run on record got the carousel, on this build
// or an earlier one
export function getOnboardingFlowVersion( ): OnboardingFlowVersion {
  return store.getString( ONBOARDING_FLOW_VERSION ) === "onboarding_v2"
    ? "onboarding_v2"
    : "onboarding_v1";
}

export function getOnboardingCohort( ): string | undefined {
  return store.getString( ONBOARDING_COHORT );
}

// Whether the person agreed to the terms on the onboarding Welcome step,
// which is what lets analytics collection begin before sign-in
export function hasAnalyticsConsent( ): boolean {
  return store.getBoolean( ANALYTICS_CONSENTED ) ?? false;
}

export function setAnalyticsConsent( ) {
  store.set( ANALYTICS_CONSENTED, true );
}

// The baked-in environment prefix (e.g. "STAGING") the app should read
// Config vars through, or undefined for the default environment. Lives in
// this sign-out-surviving store because switching environments triggers a
// hard sign out.
export function getEnvironmentOverride(): string | undefined {
  return store.getString( ENVIRONMENT_OVERRIDE );
}

export function setEnvironmentOverride( prefix: string | null ) {
  if ( prefix ) {
    store.set( ENVIRONMENT_OVERRIDE, prefix );
  } else {
    store.delete( ENVIRONMENT_OVERRIDE );
  }
}
