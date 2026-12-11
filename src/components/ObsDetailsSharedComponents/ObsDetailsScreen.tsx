import { useNetInfo } from "@react-native-community/netinfo";
import { useRoute } from "@react-navigation/native";
import SavedMatchContainer from "components/ObsDetailsDefaultMode/SavedMatch/SavedMatchContainer";
import ObsDetailsContainer
  from "components/ObsDetailsSharedComponents/ObsDetailsContainer";
import ActivityIndicator from "components/SharedComponents/ActivityIndicator";
import { ScreenShell } from "components/SharedComponents/ViewWrapper";
import { View } from "components/styledComponents";
import type { TabStackScreenProps } from "navigation/types";
import React, { useMemo, useState } from "react";
import Observation from "realmModels/Observation";
import {
  useCurrentUser,
  useFeatureFlag,
  useLocalObservation,
  useRemoteObservation,
} from "sharedHooks";
import { FeatureFlag } from "stores/createFeatureFlagSlice";

const ObsDetailsScreen = () => {
  const { params } = useRoute<TabStackScreenProps<"ObsDetails">["route"]>( );
  const {
    uuid,
  } = params;
  const currentUser = useCurrentUser( );
  const isConnected = !!useNetInfo( ).isConnected;
  const matchV2Enabled = useFeatureFlag( FeatureFlag.MatchV2Enabled );

  const [remoteObsWasDeleted, setRemoteObsWasDeleted] = useState( false );

  const {
    localObservation,
    markDeletedLocally,
    markViewedLocally,
  } = useLocalObservation( uuid );

  const fetchRemoteObservationEnabled = !!(
    !remoteObsWasDeleted
    && ( !localObservation || localObservation?.wasSynced( ) )
    && isConnected
  );

  const {
    remoteObservation,
    refetchRemoteObservation,
    isRefetching,
    fetchRemoteObservationError,
  } = useRemoteObservation( uuid, fetchRemoteObservationEnabled );

  const observation = localObservation || Observation.mapApiToRealm( remoteObservation );

  // In theory the only situation in which an observation would not have a
  // user is when a user is not signed but has made a new observation in the
  // app. Also in theory that user should not be able to get to ObsDetail for
  // those observations, just ObsEdit. But.... let's be safe.
  const belongsToCurrentUser = (
    observation?.user?.id === currentUser?.id
    || ( !observation?.user && !observation?.id )
  );

  const showSavedMatch = useMemo( () => (
    // Saved match screen is used when:
    // 1. Match V2 is off. with V2, Match is only for drafts, so a saved observation will never
    //    show a Match look-alike, and any route that lands here should shows ObsDetails instead
    // 2. AND it's the current user's observation (or an observation being created)
    // 3. AND the observation hasn't been synced yet
    // TODO(MOB-2070): delete this branch and SavedMatch when V1 is removed
    !!( !matchV2Enabled
      && ( belongsToCurrentUser || !observation?.user )
      && localObservation
      && !localObservation.wasSynced() )
  ), [belongsToCurrentUser, localObservation, matchV2Enabled, observation?.user] );

  if ( showSavedMatch ) {
    return (
      <SavedMatchContainer
        observation={observation}
      />
    );
  }

  const isLoadingObservation = !observation
    && fetchRemoteObservationEnabled
    && !fetchRemoteObservationError;

  if ( isLoadingObservation ) {
    return (
      <ScreenShell testID="ObsDetails.loading">
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size={50} />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ObsDetailsContainer
      observation={observation}
      uuid={uuid}
      localObservation={localObservation}
      markViewedLocally={markViewedLocally}
      markDeletedLocally={markDeletedLocally}
      remoteObservation={remoteObservation}
      remoteObsWasDeleted={remoteObsWasDeleted}
      setRemoteObsWasDeleted={setRemoteObsWasDeleted}
      fetchRemoteObservationError={fetchRemoteObservationError}
      currentUser={currentUser}
      belongsToCurrentUser={belongsToCurrentUser}
      isRefetching={isRefetching}
      refetchRemoteObservation={refetchRemoteObservation}
      isConnected={isConnected}
    />
  );
};

export default ObsDetailsScreen;
