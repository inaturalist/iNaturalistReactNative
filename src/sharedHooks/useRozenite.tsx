import * as RNFS from "@dr.pogodin/react-native-fs";
import { useNavigation } from "@react-navigation/native";
import { createSection, useRozeniteControlsPlugin } from "@rozenite/controls-plugin";
import {
  createRNFSAdapter,
  useFileSystemDevTools,
} from "@rozenite/file-system-plugin";
import { useNetworkActivityDevTools } from "@rozenite/network-activity-plugin";
import { useRequireProfilerDevTools } from "@rozenite/require-profiler-plugin";
import type { StorageAdapter } from "@rozenite/storage-plugin";
import { useRozeniteStoragePlugin } from "@rozenite/storage-plugin";
import { useTanStackQueryDevTools } from "@rozenite/tanstack-query-plugin";
import { useQueryClient } from "@tanstack/react-query";
import { useFeatureFlagForDebug } from "components/Developer/FeatureFlags";
import { deleteAccessToken } from "components/LoginSignUp/AuthenticationService";
import type { PropsWithChildren } from "react";
import React, { useMemo, useState } from "react";
import { Button, View } from "react-native";
import RNRestart from "react-native-restart";
import { openInatUrl, parseInatUrl } from "sharedHelpers/inatUrlNavigation";
import {
  store as installDataMMKVStorage,
  useOnboardingShown,
  useOnboardingV2Shown,
} from "sharedHelpers/installData";
import { FeatureFlag } from "stores/createFeatureFlagSlice";

interface RozeniteOptions {
  storageAdapters: StorageAdapter[];
}

const launchHaltStorageKey = "haltLaunch";

// eslint-disable-next-line arrow-body-style
export const shouldHaltLaunchForDebug = ( ) => {
  const result = installDataMMKVStorage.getBoolean( launchHaltStorageKey ) || false;
  // just unset this on read: make each halted launch intentional
  installDataMMKVStorage.delete( launchHaltStorageKey );
  return result;
};

export const HaltedLaunch = ( { children }: PropsWithChildren ) => {
  const [unhalted, setUnhalted] = useState( false );
  if ( unhalted ) {
    return children;
  }
  return (
    // eslint-disable-next-line react-native/no-inline-styles
    <View style={{ justifyContent: "center", alignItems: "center", flex: 1 }}>
      <Button title="Continue App Launch" onPress={() => setUnhalted( true )} />
    </View>
  );
};
HaltedLaunch.displayName = "HaltedLaunch";

// TODO: the react-navigation rozenite plugin is called elsewhere and should be moved here
// src/navigation/OfflineNavigationGuard.tsx. We need to lift the navRef state
// up to where useRozenite is called so it can be used as an option here.

// note: Rozenite plugins are automatically disabled / noops in Production builds
const useRozenite = ( { storageAdapters }: RozeniteOptions ) => {
  const [pastedInatUrl, setPastedInatUrl] = useState( "" );
  const [onboardingShown, setOnboardingShown] = useOnboardingShown( );
  const [onboardingV2Shown, setOnboardingV2Shown] = useOnboardingV2Shown( );
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  useTanStackQueryDevTools( queryClient );
  useNetworkActivityDevTools( );
  useRozeniteStoragePlugin( {
    storages: storageAdapters,
  } );
  useRequireProfilerDevTools( );
  useFileSystemDevTools( {
    adapter: createRNFSAdapter( RNFS ),
  } );
  const {
    resolvedValue: traditionalProjectsEnabled,
    setOverride: setTraditionalProjectsEnabled,
  } = useFeatureFlagForDebug( FeatureFlag.TraditionalProjectsEnabled );
  const {
    resolvedValue: myObservationsSmallGridViewEnabled,
    setOverride: setMyObservationsSmallGridViewEnabled,
  } = useFeatureFlagForDebug( FeatureFlag.MyObservationsSmallGridViewEnabled );
  const {
    resolvedValue: photoEditingEnabled,
    setOverride: setPhotoEditingEnabled,
  } = useFeatureFlagForDebug( FeatureFlag.PhotoEditingEnabled );
  const {
    resolvedValue: onboardingV2Enabled,
    setOverride: setOnboardingV2Enabled,
  } = useFeatureFlagForDebug( FeatureFlag.OnboardingV2Enabled );
  const {
    resolvedValue: matchV2Enabled,
    setOverride: setMatchV2Enabled,
  } = useFeatureFlagForDebug( FeatureFlag.MatchV2Enabled );
  const {
    resolvedValue: matchCommunityNotesEnabled,
    setOverride: setMatchCommunityNotesEnabled,
  } = useFeatureFlagForDebug( FeatureFlag.MatchCommunityNotesEnabled );
  const {
    resolvedValue: matchCommunityNotesNonEnglishEnabled,
    setOverride: setMatchCommunityNotesNonEnglishEnabled,
  } = useFeatureFlagForDebug( FeatureFlag.MatchCommunityNotesNonEnglishEnabled );

  const sections = useMemo(
    () => [
      createSection( {
        id: "operations",
        title: "Operations",
        items: [
          {
            id: "halt-launch",
            type: "button",
            title: "Restart & Halt",
            description:
              "Restarts the app and renders a placeholder root component. "
              + "Useful for attaching a debugger or starting a profiling session.",
            onPress: () => {
              installDataMMKVStorage.set( launchHaltStorageKey, true );
              RNRestart.restart();
            },
          },
          {
            id: "onboarding-shown",
            type: "toggle",
            title: "Onboarding shown",
            value: !!onboardingShown,
            onUpdate: () => {
              setOnboardingShown( !onboardingShown );
            },
          },
          {
            id: "onboarding-v2-shown",
            type: "toggle",
            title: "Onboarding v2 shown",
            value: !!onboardingV2Shown,
            onUpdate: () => {
              setOnboardingV2Shown( !onboardingV2Shown );
            },
          },
          {
            id: "open-inat-url",
            type: "input",
            title: "Open iNat URL",
            description: "Paste an observation, taxon, project, or post URL.",
            value: pastedInatUrl,
            placeholder: "https://www.inaturalist.org/observations/12345",
            applyLabel: "Go",
            validate: ( next: string ) => ( parseInatUrl( next )
              ? { valid: true }
              : { valid: false, message: "Not a recognized iNaturalist URL." } ),
            onUpdate: async ( next: string ) => {
              setPastedInatUrl( next );
              const parsed = parseInatUrl( next );
              // known ts errors, tolerating this in dev-only code
              if ( parsed && navigation.isReady( ) ) {
                await openInatUrl( parsed, navigation );
              }
            },
          },
          {
            id: "nuke-access-token",
            type: "button",
            title: "Nuke access token",
            description:
              "Deletes the OAuth access token from sensitive storage. "
              + "Leaves the Realm user and JWT in place for testing re-login mid-session.",
            onPress: () => {
              deleteAccessToken();
            },
          },
        ],
      } ),
      createSection( {
        id: "feature-flags",
        title: "Feature Flags",
        items: [
          {
            id: "traditional-projects",
            type: "toggle",
            title: "TraditionalProjects",
            value: traditionalProjectsEnabled,
            onUpdate: () => {
              setTraditionalProjectsEnabled( !traditionalProjectsEnabled );
            },
          },
          {
            id: "my-observations-small-grid-view",
            type: "toggle",
            title: "My Observations Small Grid View",
            value: myObservationsSmallGridViewEnabled,
            onUpdate: () => {
              setMyObservationsSmallGridViewEnabled( !myObservationsSmallGridViewEnabled );
            },
          },
          {
            id: "photo-editing",
            type: "toggle",
            title: "Photo Editing",
            value: photoEditingEnabled,
            onUpdate: () => {
              setPhotoEditingEnabled( !photoEditingEnabled );
            },
          },
          {
            id: "onboarding-v2",
            type: "toggle",
            title: "Onboarding V2",
            value: onboardingV2Enabled,
            onUpdate: () => {
              setOnboardingV2Enabled( !onboardingV2Enabled );
            },
          },
          {
            id: "match-v2",
            type: "toggle",
            title: "Match V2",
            value: matchV2Enabled,
            onUpdate: () => {
              setMatchV2Enabled( !matchV2Enabled );
            },
          },
          {
            id: "match-community-notes",
            type: "toggle",
            title: "Match Community Notes",
            value: matchCommunityNotesEnabled,
            onUpdate: () => {
              setMatchCommunityNotesEnabled( !matchCommunityNotesEnabled );
            },
          },
          {
            id: "match-community-notes-non-english",
            type: "toggle",
            title: "Match Community Notes (non-English)",
            value: matchCommunityNotesNonEnglishEnabled,
            onUpdate: () => {
              setMatchCommunityNotesNonEnglishEnabled( !matchCommunityNotesNonEnglishEnabled );
            },
          },
        ],
      } ),
    ],
    [
      pastedInatUrl,
      onboardingShown,
      setOnboardingShown,
      onboardingV2Shown,
      setOnboardingV2Shown,
      navigation,
      traditionalProjectsEnabled,
      setTraditionalProjectsEnabled,
      myObservationsSmallGridViewEnabled,
      setMyObservationsSmallGridViewEnabled,
      photoEditingEnabled,
      setPhotoEditingEnabled,
      onboardingV2Enabled,
      setOnboardingV2Enabled,
      matchV2Enabled,
      setMatchV2Enabled,
      matchCommunityNotesEnabled,
      setMatchCommunityNotesEnabled,
      matchCommunityNotesNonEnglishEnabled,
      setMatchCommunityNotesNonEnglishEnabled,
    ],
  );

  useRozeniteControlsPlugin( { sections } );
};

export default useRozenite;
