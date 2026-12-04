import { useNetInfo } from "@react-native-community/netinfo";
import { useNavigation } from "@react-navigation/native";
import ObsPressable from "components/ObservationsFlashList/ObsPressable";
import React from "react";
import { Alert } from "react-native";
import type { UserPojo } from "realmModels/User";
import {
  useFeatureFlag, useLayoutPrefs, useListItemObservation, useNavigateToObsEdit, useTranslation,
} from "sharedHooks";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import { UPLOAD_PENDING } from "stores/createUploadObservationsSlice";
import useStore from "stores/useStore";

interface Props {
  currentUser: UserPojo | null;
  height: number;
  uuid: string;
  width: number;
}

// The connected wrapper for one small grid tile: it reads the observation from Realm, owns the
// per-observation state and the press handlers, and hands them to ObsPressable, which renders the
// presentational SmallGridObsItem.
// This subscribes to the upload store itself, with selectors narrow enough to return
// primitives, so an upload progress tick re-renders only the cell that's actually uploading.

const SmallGridObsItemContainer = ( {
  currentUser,
  height,
  uuid,
  width,
}: Props ) => {
  const { t } = useTranslation( );
  const { isDefaultMode } = useLayoutPrefs( );
  const { isConnected } = useNetInfo( );
  const navigation = useNavigation( );
  const navigateToObsEdit = useNavigateToObsEdit( );
  const matchV2Enabled = useFeatureFlag( FeatureFlag.MatchV2Enabled );

  const queued = useStore( state => state.uploadQueue.includes( uuid ) );
  const activeProgress = useStore(
    state => state.totalUploadProgress.find( o => o.uuid === uuid )?.totalProgress,
  );
  // Actions are stable references, so selecting them doesn't cause re-renders
  const addToUploadQueue = useStore( state => state.addToUploadQueue );
  const addTotalToolbarIncrements = useStore( state => state.addTotalToolbarIncrements );
  const setStartUploadObservations = useStore( state => state.setStartUploadObservations );

  // The only Realm subscription for this tile: ObsPressable gets the observation from here
  const observation = useListItemObservation( uuid );
  // Not the needs_sync column, which is cleared as soon as the observation record itself gets a
  // server id, even if its photos or sounds are still uploading
  const obsNeedsSync = observation?.needsSync( ) ?? false;

  // undefined means "not currently uploading", which is how ObsUploadStatus decides whether
  // to render an upload icon at all, so only coalesce to 0 for observations that need syncing
  const uploadProgress = obsNeedsSync
    ? activeProgress ?? 0
    : activeProgress;

  const onItemPress = ( ) => {
    const neverUploaded = !!observation && !observation.wasSynced( );
    // Advanced mode: anything with unsynced changes opens in ObsEdit
    const opensInObsEditInAdvancedMode = obsNeedsSync && !isDefaultMode;
    // MOB-2041: with Match V2, Match is only for drafts, so a never-uploaded observation
    // reopens in ObsEdit instead of SavedMatch
    const opensInObsEditWithMatchV2 = matchV2Enabled && neverUploaded;
    if ( observation && ( opensInObsEditInAdvancedMode || opensInObsEditWithMatchV2 ) ) {
      navigateToObsEdit( observation );
      return;
    }
    navigation.navigate( {
      key: `Obs-MyObservationsSmallGrid-${uuid}`,
      name: "ObsDetails",
      params: { uuid },
    } );
  };

  const onUploadButtonPress = ( ) => {
    if ( queued || !observation ) return;
    if ( isDefaultMode && observation.missingBasics( ) ) {
      navigateToObsEdit( observation );
      return;
    }
    if ( !isConnected ) {
      Alert.alert(
        t( "Internet-Connection-Required" ),
        t( "Please-try-again-when-you-are-connected-to-the-internet" ),
      );
      return;
    }
    addTotalToolbarIncrements( observation );
    addToUploadQueue( uuid );
    // Read at press time rather than subscribing, so a change in upload status doesn't
    // re-render every mounted cell
    if ( useStore.getState( ).uploadStatus === UPLOAD_PENDING ) {
      setStartUploadObservations( );
    }
  };

  return (
    <ObsPressable
      currentUser={currentUser}
      explore={false}
      height={height}
      layout="smallGrid"
      observation={observation}
      onItemPress={onItemPress}
      onUploadButtonPress={onUploadButtonPress}
      queued={queued}
      unsynced={obsNeedsSync}
      uploadProgress={uploadProgress}
      uuid={uuid}
      width={width}
    />
  );
};

export default React.memo( SmallGridObsItemContainer );
