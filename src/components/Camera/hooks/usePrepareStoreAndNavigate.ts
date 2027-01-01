import { useNavigation, useRoute } from "@react-navigation/native";
import useDeviceStorageFull from "components/Camera/hooks/useDeviceStorageFull";
import returnFromAddEvidence from "navigation/returnFromAddEvidence";
import type { NoBottomTabStackScreenProps } from "navigation/types";
import {
  useCallback,
} from "react";
import Observation from "realmModels/Observation";
import ObservationPhoto from "realmModels/ObservationPhoto";
import { log } from "sharedHelpers/logger";
import {
  useLayoutPrefs,
} from "sharedHooks";
import { SCREEN_AFTER_PHOTO_EVIDENCE } from "stores/createLayoutSlice";
import useStore from "stores/useStore";

// Relative import so MOCK_MODE=e2e resolves fetchPlaceName.e2e-mock (Metro sourceExts).
import fetchPlaceName from "../../../sharedHelpers/fetchPlaceName";
import savePhotosToPhotoLibrary from "../helpers/savePhotosToPhotoLibrary";

const logger = log.extend( "usePrepareStoreAndNavigate" );

const usePrepareStoreAndNavigate = ( ) => {
  const navigation = useNavigation<NoBottomTabStackScreenProps<"Camera">["navigation"]>( );
  const { params } = useRoute<NoBottomTabStackScreenProps<"Camera">["route"]>( );
  const addEvidence = params?.addEvidence;
  const lastScreen = params?.lastScreen;
  const setObservations = useStore( state => state.setObservations );
  const updateObservations = useStore( state => state.updateObservations );
  const evidenceToAdd = useStore( state => state.evidenceToAdd );
  const cameraUris = useStore( state => state.cameraUris );
  const currentObservation = useStore( state => state.currentObservation );
  const addCameraRollUris = useStore( state => state.addCameraRollUris );
  const currentObservationIndex = useStore( state => state.currentObservationIndex );
  const observations = useStore( state => state.observations );
  const setSavingPhoto = useStore( state => state.setSavingPhoto );
  const setCameraState = useStore( state => state.setCameraState );
  const setSentinelFileName = useStore( state => state.setSentinelFileName );
  const { screenAfterPhotoEvidence, isDefaultMode } = useLayoutPrefs( );

  const { deviceStorageFull, showStorageFullAlert } = useDeviceStorageFull( );

  const numOfObsPhotos = currentObservation?.observationPhotos?.length || 0;

  const handleSavingToPhotoLibrary = useCallback( async (
    uris,
    userLocation,
    logStageIfAICamera,
  ) => {
    await logStageIfAICamera( "save_photos_to_photo_library_start" );
    if ( deviceStorageFull ) {
      await logStageIfAICamera( "save_photos_to_photo_library_error" );
      showStorageFullAlert( );
      return Promise.resolve( );
    }
    setSavingPhoto( true );
    try {
      const savedPhotoUris = await savePhotosToPhotoLibrary( uris, userLocation );
      await logStageIfAICamera( "save_photos_to_photo_library_complete" );
      if ( savedPhotoUris.length > 0 ) {
        // Save these camera roll URIs, so later on observation editor can update
        // the EXIF metadata of these photos, once we retrieve a location.
        addCameraRollUris( savedPhotoUris );
      }
      // When we've persisted photos to the observation, we don't need them in
      // state anymore
      setCameraState( { evidenceToAdd: [], cameraUris: [] } );
    } finally {
      setSavingPhoto( false );
    }
    return null;
  }, [
    addCameraRollUris,
    deviceStorageFull,
    setCameraState,
    setSavingPhoto,
    showStorageFullAlert,
  ] );

  const createObsWithCameraPhotos = useCallback( async (
    uris,
    userLocation,
    logStageIfAICamera,
    completeStageIfAICamera,
    visionResult,
  ) => {
    const newObservation = await Observation.new( );

    // 20240709 amanda - this is temporary since we'll want to move this code to
    // Suggestions after the changes to permissions github issue is complete, and
    // we'll be able to updateObservationKeys on the observation there
    if ( userLocation?.latitude ) {
      const placeName = await fetchPlaceName( userLocation.latitude, userLocation.longitude );
      newObservation.latitude = userLocation?.latitude;
      newObservation.longitude = userLocation?.longitude;
      newObservation.positional_accuracy = userLocation?.positional_accuracy;
      newObservation.place_guess = placeName;
    }
    newObservation.observationPhotos = await ObservationPhoto
      .createObsPhotosWithPosition( uris, {
        position: 0,
        local: true,
      } );
    if ( !isDefaultMode
        && screenAfterPhotoEvidence === SCREEN_AFTER_PHOTO_EVIDENCE.OBS_EDIT
        && visionResult ) {
      newObservation.taxon = visionResult.taxon;
    }
    setObservations( [newObservation] );
    // Not awaited so navigation isn't blocked; .finally() keeps this after
    // the stages logged above.
    handleSavingToPhotoLibrary(
      uris,
      userLocation,
      logStageIfAICamera,
    )
      .catch( e => logger.error( "createObsWithCameraPhotos: error saving to photo library", e ) )
      .finally( ( ) => {
        completeStageIfAICamera( );
        setSentinelFileName( null );
      } );
  }, [
    isDefaultMode,
    screenAfterPhotoEvidence,
    setObservations,
    setSentinelFileName,
    handleSavingToPhotoLibrary,
  ] );

  const updateObsWithCameraPhotos = useCallback( async (
    userLocation,
    logStageIfAICamera,
    completeStageIfAICamera,
  ) => {
    const obsPhotos = await ObservationPhoto.createObsPhotosWithPosition(
      evidenceToAdd,
      {
        position: numOfObsPhotos,
        local: true,
      },
    );
    const updatedCurrentObservation = Observation
      .appendObsPhotos( obsPhotos, currentObservation );

    const updatedObservations = [...observations];
    updatedObservations[currentObservationIndex] = updatedCurrentObservation;
    updateObservations( updatedObservations );
    // Not awaited so navigation isn't blocked; .finally() keeps this after
    // the stages logged above.
    handleSavingToPhotoLibrary(
      evidenceToAdd,
      userLocation,
      logStageIfAICamera,
    )
      .catch( e => logger.error( "updateObsWithCameraPhotos: error saving to photo library", e ) )
      .finally( ( ) => {
        completeStageIfAICamera( );
        setSentinelFileName( null );
      } );
  }, [
    evidenceToAdd,
    numOfObsPhotos,
    currentObservation,
    observations,
    currentObservationIndex,
    updateObservations,
    setSentinelFileName,
    handleSavingToPhotoLibrary,
  ] );

  const prepareStoreAndNavigate = useCallback( async ( {
    userLocation,
    newPhotoState,
    logStageIfAICamera,
    completeStageIfAICamera,
    visionResult,
  } ) => {
    if ( userLocation !== null ) {
      logStageIfAICamera( "fetch_user_location_complete" );
    }
    // when backing out from ObsEdit -> Suggestions -> Camera, create a
    // new observation
    const uris = newPhotoState?.cameraUris || cameraUris;
    if ( addEvidence ) {
      await updateObsWithCameraPhotos( userLocation, logStageIfAICamera, completeStageIfAICamera );
      return returnFromAddEvidence(
        navigation,
        lastScreen === "Match"
          ? "Match"
          : "ObsEdit",
        { lastScreen: "Camera" },
      );
    }

    await createObsWithCameraPhotos(
      uris,
      userLocation,
      logStageIfAICamera,
      completeStageIfAICamera,
      visionResult,
    );

    // Camera (multicapture and ai) in default mode should only go to Match screen
    if ( isDefaultMode ) {
      return navigation.push( "Match", {
        entryScreen: "CameraWithDevice",
        lastScreen: "CameraWithDevice",
      } );
    }
    // Camera navigates based on user settings to Match, Suggestions, or ObsEdit
    return navigation.push( screenAfterPhotoEvidence, {
      entryScreen: "CameraWithDevice",
      lastScreen: "CameraWithDevice",
    } );
  }, [
    cameraUris,
    addEvidence,
    createObsWithCameraPhotos,
    navigation,
    lastScreen,
    updateObsWithCameraPhotos,
    screenAfterPhotoEvidence,
    isDefaultMode,
  ] );

  return prepareStoreAndNavigate;
};

export default usePrepareStoreAndNavigate;
