import NetInfo, { useNetInfo } from "@react-native-community/netinfo";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { ApiPhoto, ApiSuggestion } from "api/types";
import { MAX_PHOTOS_ALLOWED } from "components/Camera/StandardCamera/StandardCamera";
import AddEvidenceSheet from "components/ObsEdit/Sheets/AddEvidenceSheet";
import { Body3, DateTimePicker, Heading4 } from "components/SharedComponents";
import { BottomInsetViewWrapper } from "components/SharedComponents/ViewWrapper";
import { MAX_SOUNDS_ALLOWED } from "components/SoundRecorder/SoundRecorder";
import { View } from "components/styledComponents";
import orderBy from "lodash/orderBy";
import type {
  NoBottomTabStackScreenProps,
  SharedStackParamList,
  TabStackScreenProps,
} from "navigation/types";
import { RealmContext } from "providers/contexts";
import React, {
  useCallback,
  useEffect, useLayoutEffect, useMemo, useRef, useState,
} from "react";
import type { ScrollView } from "react-native";
import Photo from "realmModels/Photo";
import type { RealmPhoto, RealmTaxon } from "realmModels/types";
import { formatISONoSeconds } from "sharedHelpers/dateAndTime";
import fetchPlaceName from "sharedHelpers/fetchPlaceName";
import saveObservation from "sharedHelpers/saveObservation";
import shouldFetchObservationLocation from "sharedHelpers/shouldFetchObservationLocation";
import {
  useCurrentUser,
  useExitObservationFlow,
  useLayoutPrefs,
  useLocationPermission,
  useNavigateToObsEdit,
} from "sharedHooks";
import useDebugMode from "sharedHooks/useDebugMode";
import useFeatureFlag from "sharedHooks/useFeatureFlag";
import useObservationLocation from "sharedHooks/useObservationLocation";
import useSuggestions from "sharedHooks/useSuggestions/useSuggestions";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import { FIREBASE_TRACE_ATTRIBUTES, FIREBASE_TRACES } from "stores/createFirebaseTraceSlice";
import { UPLOAD_IN_PROGRESS } from "stores/createUploadObservationsSlice";
import useStore from "stores/useStore";

import tryToReplaceWithLocalTaxon from "./helpers/tryToReplaceWithLocalTaxon";
import Match from "./Match";
import PreMatchLoadingScreen from "./PreMatchLoadingScreen";
import deriveMatchState, {
  getMissingData,
  hasMissingData,
  toMatchV2Observation,
} from "./V2/deriveMatchState";
import { MatchV2Provider } from "./V2/MatchV2Context";
import MatchV2Screen from "./V2/MatchV2Screen";
import type { MatchV2Actions, OpenTaxonDetailsOptions } from "./V2/types";
import useMatchV2Data from "./V2/useMatchV2Data";

export type MatchButtonAction = "save" | "discard";

const { useRealm } = RealmContext;

const MatchContainer = ( ) => {
  const { isDebug } = useDebugMode( );
  const scrollRef = useRef<ScrollView>( null );
  const currentObservation = useStore( state => state.currentObservation );
  const getCurrentObservation = useStore( state => state.getCurrentObservation );
  const cameraRollUris = useStore( state => state.cameraRollUris );
  const updateObservationKeys = useStore( state => state.updateObservationKeys );
  const replacePhotoInObservation = useStore( state => state.replacePhotoInObservation );
  const addToUploadQueue = useStore( state => state.addToUploadQueue );
  const addTotalToolbarIncrements = useStore( state => state.addTotalToolbarIncrements );
  const setStartUploadObservations = useStore( state => state.setStartUploadObservations );
  const currentUser = useCurrentUser( );
  const { isDefaultMode } = useLayoutPrefs( );
  const photoEditingEnabled = useFeatureFlag( FeatureFlag.PhotoEditingEnabled );
  const matchV2Enabled = useFeatureFlag( FeatureFlag.MatchV2Enabled );
  // isConnected is null until NetInfo's first check, which finishes long
  // before Match opens
  const { isConnected } = useNetInfo( );
  const navigateToObsEdit = useNavigateToObsEdit( );
  const navigation = useNavigation<
    NoBottomTabStackScreenProps<"Match">["navigation"] &
    TabStackScreenProps<"Match">["navigation"]
  >( );

  const {
    hasPermissions,
    renderPermissionsGate,
    requestPermissions,
  } = useLocationPermission( );

  const obsPhotos = currentObservation?.observationPhotos;

  const observationPhoto = obsPhotos?.[0]?.photo?.url
    || obsPhotos?.[0]?.photo?.localFilePath;
  // While the first photo has edits waiting for the media viewer to close,
  // keep identifying the photo as it was, so suggestions don't change behind
  // the viewer. Closing the viewer identifies the edited photo
  const [photoBeforeEdits, setPhotoBeforeEdits] = useState<string>( );
  const photoToIdentify = photoBeforeEdits || observationPhoto;

  const realm = useRealm( );
  const exitObservationFlow = useExitObservationFlow( {
    skipStoreReset: true,
  } );

  const evidenceHasLocation = !!currentObservation?.latitude;

  const [iconicTaxon, setIconicTaxon] = useState<RealmTaxon>( );
  const [currentUserLocation, setCurrentUserLocation] = useState<{
    latitude?: number;
    longitude?: number;
  } | null>( null );

  const stopFirebaseTrace = useStore( state => state.stopFirebaseTrace );

  // Read once, then replaced by the first GPS fix, so later fixes don't each
  // ask the AI again
  const [suggestionLocation, setSuggestionLocation] = useState( ( ) => (
    evidenceHasLocation
      ? { latitude: currentObservation?.latitude, longitude: currentObservation?.longitude }
      : null
  ) );

  // Wait until we know about location permission so we don't ask without
  // location and then again with it
  const permissionsKnown = hasPermissions !== undefined;

  const {
    suggestions,
    isLoading,
    onlineStatus,
    offlineStatus,
    onlineError,
    offlineError,
    usingOfflineSuggestions,
    retry: retrySuggestions,
  } = useSuggestions( {
    photoUri: photoToIdentify,
    location: suggestionLocation,
    enabled: permissionsKnown,
    observationUuid: currentObservation?.uuid,
  } );

  const [hasRefetchedSuggestions, setHasRefetchedSuggestions] = useState( false );
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<number | undefined>( undefined );

  // Picked in taxon search (MOB-2020). Held from SAVE on, because saving a
  // group writes the same keys
  const [pickAtSave, setPickAtSave] = useState<{ taxon?: RealmTaxon }>( );
  const pickInStore = matchV2Enabled
    && currentObservation?.owners_identification_from_vision === false
    ? currentObservation.taxon
    : undefined;
  const userSelectedTaxon = pickAtSave
    ? pickAtSave.taxon
    : pickInStore;
  const userSelectedTaxonId = userSelectedTaxon?.id;

  const orderedSuggestions = useMemo( () => {
    if ( !suggestions || suggestions.length === 0 ) return [];

    const orderedList = [...suggestions.otherSuggestions];
    if ( suggestions?.topSuggestion ) {
      orderedList.unshift( suggestions.topSuggestion );
    }

    return orderBy(
      orderedList,
      suggestion => suggestion.combined_score,
      ["desc"],
    );
  }, [suggestions] );

  const topSuggestion = useMemo( () => {
    if ( selectedSuggestionId ) {
      return orderedSuggestions.find( s => s.taxon.id === selectedSuggestionId );
    }
    // topSuggestion is already a confident score or a common ancestor. With
    // neither, V2 shows the top result as the match until Product's designs for
    // a not-confident result land. Remove this to restore V2's no-ID handling
    if ( matchV2Enabled ) return suggestions?.topSuggestion ?? orderedSuggestions[0];
    return suggestions?.topSuggestion;
  }, [suggestions, orderedSuggestions, selectedSuggestionId, matchV2Enabled] );

  const scrollToTop = useCallback( () => {
    if ( scrollRef.current ) {
      scrollRef.current.scrollTo( { y: 0, animated: true } );
    }
  }, [] );

  const [needLocation, setNeedLocation] = useState(
    () => shouldFetchObservationLocation( currentObservation ),
  );
  // ObsEdit works this out again each time it opens. Match stays mounted while
  // photos are added, so without this the phone's location could replace the one
  // an imported photo brought
  const [photosAtLocationCheck, setPhotosAtLocationCheck] = useState( obsPhotos );
  if ( obsPhotos !== photosAtLocationCheck ) {
    setPhotosAtLocationCheck( obsPhotos );
    if ( needLocation && !shouldFetchObservationLocation( currentObservation ) ) {
      setNeedLocation( false );
    }
  }
  const shouldFetchLocation = !!( hasPermissions && needLocation );

  const {
    isFetchingLocation,
    userLocation,
  } = useObservationLocation( { shouldFetchLocation } );

  const navToLocationPicker = useCallback( ( ) => {
    setNeedLocation( false );
    navigation.navigate( "LocationPicker" );
  }, [navigation] );

  const latitude = currentObservation?.latitude;
  const longitude = currentObservation?.longitude;
  const hasLocation = !!( latitude && longitude );

  const handleAddLocationPressed = ( ) => {
    if ( !hasLocation && !hasPermissions ) {
      requestPermissions();
    } else {
      navToLocationPicker();
    }
  };

  const getCurrentUserPlaceName = useCallback( async () => {
    if ( currentUserLocation?.latitude ) {
      const placeGuess
      = await fetchPlaceName( currentUserLocation?.latitude, currentUserLocation?.longitude );
      if ( placeGuess ) {
        updateObservationKeys( { place_guess: placeGuess } );
      }
    }
  }, [currentUserLocation, updateObservationKeys] );

  useEffect( () => {
    if ( userLocation === currentUserLocation ) return;
    if ( !userLocation?.latitude ) return;

    setCurrentUserLocation( userLocation );
    updateObservationKeys( userLocation );

    getCurrentUserPlaceName();

    if ( !hasRefetchedSuggestions ) {
      setSuggestionLocation( {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
      } );
      setHasRefetchedSuggestions( true );
      scrollToTop( );
    }
  }, [
    userLocation,
    currentUserLocation,
    hasRefetchedSuggestions,
    updateObservationKeys,
    getCurrentUserPlaceName,
    scrollToTop,
  ] );

  const chooseAlternative = useCallback( ( taxonIdChosen: number ) => {
    setSelectedSuggestionId( taxonIdChosen );
    if ( userSelectedTaxonId !== undefined ) {
      updateObservationKeys( {
        owners_identification_from_vision: null,
        taxon: undefined,
      } );
    }
    scrollToTop( );
  }, [scrollToTop, updateObservationKeys, userSelectedTaxonId] );

  useEffect( ( ) => {
    if ( userSelectedTaxonId !== undefined ) scrollToTop( );
  }, [scrollToTop, userSelectedTaxonId] );

  const onSuggestionChosen = useCallback( ( selection: ApiSuggestion ) => {
    setSelectedSuggestionId( selection.taxon.id );
    scrollToTop( );
  }, [scrollToTop] );

  // Edited copies replace the originals in the observation. Only the first
  // photo is identified, so only its edits need new suggestions
  const editPhotoInViewer = useCallback( ( uri: string, newLocalFilePath: string ) => {
    const firstPhotoUri = Photo.getLocalPhotoUri( obsPhotos?.[0]?.photo?.localFilePath );
    if ( uri === firstPhotoUri ) {
      setPhotoBeforeEdits( photo => photo || observationPhoto );
    }
    replacePhotoInObservation( uri, newLocalFilePath );
  }, [obsPhotos, observationPhoto, replacePhotoInObservation] );

  const identifyEditedPhoto = useCallback( ( ) => {
    if ( !photoBeforeEdits ) return;
    setPhotoBeforeEdits( undefined );
    // The chosen suggestion was for the photo before it was edited
    setSelectedSuggestionId( undefined );
  }, [photoBeforeEdits] );

  const taxon = topSuggestion?.taxon;
  const taxonId = taxon?.id;

  // not the prettiest code; trying to be consistent about showing common name
  // and taxon photo for offline suggestions in AICamera and otherSuggestions
  // without relying on the useTaxon hook which only deals with one taxon at a time
  const topSuggestionInRealm = realm.objects( "Taxon" ).filtered( "id IN $0", [taxonId] );
  const topSuggestionWithLocalTaxon = tryToReplaceWithLocalTaxon(
    topSuggestionInRealm,
    topSuggestion,
  );

  const suggestionsLoading = !permissionsKnown || isLoading;
  // Settled, whether online, on-device, or neither, including when the device
  // was offline from the start or the connection dropped mid-request
  const suggestionsSettled = !suggestionsLoading && onlineStatus !== "idle";
  const answeredOnline = onlineStatus === "fetched";

  useEffect( ( ) => {
    if ( suggestionsSettled ) {
      stopFirebaseTrace(
        FIREBASE_TRACES.AI_CAMERA_TO_MATCH,
        { [FIREBASE_TRACE_ATTRIBUTES.ONLINE]: `${answeredOnline}` },
      );
    }
  }, [
    suggestionsSettled,
    answeredOnline,
    stopFirebaseTrace,
  ] );

  // Remove the top suggestion from the list of other suggestions
  const otherSuggestions = orderedSuggestions
    .filter( suggestion => suggestion.taxon.id !== taxonId );

  const openTaxonDetails = ( options?: OpenTaxonDetailsOptions ) => {
    const photo = options?.photo;
    const navParams: SharedStackParamList["TaxonDetails"] = { id: options?.taxonId ?? taxonId };
    if ( options?.usesVision !== undefined ) {
      navParams.usesVision = options.usesVision;
    }
    if ( !photo?.isRepresentativeButOtherTaxon ) {
      navParams.firstPhotoID = photo?.id;
    } else {
      navParams.representativePhoto = photo;
    }
    navigation.push( "TaxonDetails", navParams );
  };

  const navToTaxonDetails = ( photo?: ApiPhoto | RealmPhoto ) => openTaxonDetails( { photo } );

  const handleSaveOrDiscardPress = async ( action: MatchButtonAction ) => {
    if ( action === "save" ) {
      setPickAtSave( { taxon: userSelectedTaxon } );
      updateObservationKeys( {
        taxon: userSelectedTaxon || taxon || iconicTaxon,
        owners_identification_from_vision: !userSelectedTaxon && !!taxon,
      } );
      const savedObservation = await saveObservation(
        getCurrentObservation( ),
        cameraRollUris,
        realm,
      );
      // Same rule as sync: default mode skips observations missing a date or location
      const shouldUpload = !!currentUser
        && isConnected === true
        && !!savedObservation
        && !( isDefaultMode && savedObservation.missingBasics( ) );
      if ( shouldUpload ) {
        addTotalToolbarIncrements( savedObservation );
        addToUploadQueue( savedObservation.uuid );
        // If an upload is already running, add this observation to its queue instead
        // of restarting it
        if ( useStore.getState( ).uploadStatus !== UPLOAD_IN_PROGRESS ) {
          setStartUploadObservations( );
        }
      }
    }
    exitObservationFlow( );
  };

  const taxonIds = otherSuggestions?.map( suggestion => suggestion.taxon.id );
  const localTaxa = realm.objects( "Taxon" ).filtered( "id IN $0", taxonIds );

  // show local taxon photos in additional suggestions list if they're available
  const suggestionsWithLocalTaxonPhotos = otherSuggestions
    .map( suggestion => tryToReplaceWithLocalTaxon( localTaxa, suggestion ) );

  const matchV2Observation = useMemo(
    ( ) => ( currentObservation
      ? toMatchV2Observation( currentObservation )
      : null ),
    [currentObservation],
  );

  // Whether data was missing when the result first appeared, kept for the
  // rest of the visit. A location still loading doesn't count as missing, so
  // wait until it arrives or loading stops. Loading stops one
  // render before the effect above saves the location, so a received but
  // unsaved location still counts as loading
  const [startedWithMissingData, setStartedWithMissingData] = useState<boolean>( );
  if ( startedWithMissingData === undefined && !suggestionsLoading && matchV2Observation ) {
    const locationPending = !matchV2Observation.location
      && ( isFetchingLocation || !!userLocation?.latitude );
    const missingNow = hasMissingData( getMissingData( matchV2Observation, locationPending ) );
    if ( missingNow || !locationPending ) {
      setStartedWithMissingData( missingNow );
    }
  }

  const [showDatePicker, setShowDatePicker] = useState( false );
  const closeDatePicker = ( ) => setShowDatePicker( false );
  // same as ObsEdit's DatePicker saves it
  const handleDatePicked = ( value: Date ) => {
    updateObservationKeys( { observed_on_string: formatISONoSeconds( value ) } );
    closeDatePicker( );
  };

  const [showAddEvidenceSheet, setShowAddEvidenceSheet] = useState( false );
  // Match stays mounted under the camera, and the sheet would stay on top of it
  useFocusEffect( useCallback(
    ( ) => ( ) => setShowAddEvidenceSheet( false ),
    [setShowAddEvidenceSheet],
  ) );

  // The connection when the result first appeared, then at each retry. Held
  // in between so a flapping connection doesn't reshuffle the modules; the
  // person taps retry to refresh (MOB-2043)
  const [offlineAtLastLoad, setOfflineAtLastLoad] = useState<boolean>( );
  if ( offlineAtLastLoad === undefined && !suggestionsLoading ) {
    setOfflineAtLastLoad( isConnected === false );
  }

  const matchV2State = matchV2Observation && deriveMatchState( {
    observation: matchV2Observation,
    match: topSuggestionWithLocalTaxon,
    otherMatches: suggestionsWithLocalTaxonPhotos,
    userSelectedTaxon,
    selectedIconicTaxon: iconicTaxon,
    isLoading: suggestionsLoading,
    isOffline: offlineAtLastLoad ?? isConnected === false,
    usingOfflineSuggestions,
    serverFailed: onlineStatus === "error" || onlineStatus === "timed-out",
    isFetchingLocation,
    startedWithMissingData: !!startedWithMissingData,
  } );
  const { data: matchV2Data, refetch: refetchMatchV2Data } = useMatchV2Data(
    ( matchV2Enabled && matchV2State ) || undefined,
  );

  // What V1 passes to ObsEdit from each layout: the match, the group when
  // there were no results at all, and nothing for an unconfident list
  const taxonForObsEdit = topSuggestion
    ? taxon
    : ( otherSuggestions.length === 0 && iconicTaxon ) || undefined;

  const notBuiltYet = ( ) => undefined;
  const matchV2Actions: MatchV2Actions = {
    save: ( ) => handleSaveOrDiscardPress( "save" ),
    discard: ( ) => { handleSaveOrDiscardPress( "discard" ); },
    goBack: ( ) => navigation.goBack( ),
    editObservation: ( ) => {
      if ( currentObservation ) {
        navigateToObsEdit(
          currentObservation,
          "Match",
          userSelectedTaxon
            ? undefined
            : taxonForObsEdit,
        );
      }
    },
    chooseAlternative,
    selectIconicTaxon: setIconicTaxon,
    openTaxonDetails,
    addLocation: handleAddLocationPressed,
    openLocationPicker: navToLocationPicker,
    openTaxonSearch: ( ) => navigation.navigate( "MatchTaxonSearchScreen" ),
    // TODO(post MOB-2016 follow-up) do we actually need this, PhotosSection opens its own viewer
    openMediaViewer: notBuiltYet,
    addMedia: ( ) => setShowAddEvidenceSheet( true ),
    openDatePicker: ( ) => setShowDatePicker( true ),
    setCaptive: captive => updateObservationKeys( { captive_flag: captive } ),
    // Asks NetInfo when it runs, so a retry held from an earlier render
    // doesn't act on that render's connection. Offline it only records that
    // (MOB-2043: refresh only once a connection is back)
    retry: async ( ) => {
      const { isConnected: connected } = await NetInfo.refresh( );
      const offline = connected === false;
      setOfflineAtLastLoad( offline );
      if ( offline ) return;
      retrySuggestions( );
      refetchMatchV2Data( );
    },
  };

  // V2 draws its own top bar over the photos
  useLayoutEffect( ( ) => {
    navigation.setOptions( { headerShown: !matchV2Enabled } );
  }, [navigation, matchV2Enabled] );

  return (
    <>
      <BottomInsetViewWrapper>
        {matchV2Enabled
          ? matchV2State && matchV2Observation && (
            <MatchV2Provider
              state={matchV2State}
              data={matchV2Data}
              observation={matchV2Observation}
              actions={matchV2Actions}
            >
              <MatchV2Screen scrollRef={scrollRef} />
              <DateTimePicker
                date={matchV2Observation.observedOn
                  ? new Date( matchV2Observation.observedOn )
                  : new Date( )}
                mode="datetime"
                isDateTimePickerVisible={showDatePicker}
                onDatePicked={handleDatePicked}
                toggleDateTimePicker={closeDatePicker}
              />
            </MatchV2Provider>
          )
          : (
            <Match
              observation={currentObservation}
              obsPhotos={obsPhotos}
              onSuggestionChosen={onSuggestionChosen}
              handleSaveOrDiscardPress={handleSaveOrDiscardPress}
              navToTaxonDetails={navToTaxonDetails}
              isFetchingLocation={isFetchingLocation}
              handleAddLocationPressed={handleAddLocationPressed}
              topSuggestion={topSuggestionWithLocalTaxon}
              otherSuggestions={suggestionsWithLocalTaxonPhotos}
              suggestionsLoading={suggestionsLoading}
              scrollRef={scrollRef}
              iconicTaxon={iconicTaxon}
              setIconicTaxon={setIconicTaxon}
              taxonToSave={taxon}
              onEditPhoto={photoEditingEnabled
                ? editPhotoInViewer
                : undefined}
              onMediaViewerClosed={identifyEditedPhoto}
            />
          )}
        {showAddEvidenceSheet && (
          <AddEvidenceSheet
            disableAddingMoreEvidence={
              ( obsPhotos?.length || 0 ) >= MAX_PHOTOS_ALLOWED
              || ( currentObservation?.observationSounds?.length || 0 ) >= MAX_SOUNDS_ALLOWED
            }
            onClose={( ) => setShowAddEvidenceSheet( false )}
            lastScreen="Match"
          />
        )}
        {renderPermissionsGate( {
          // If the user grants location permission while on this screen,
          // we want to start watching the location no matter how the observation
          // was created (camera, sound recorder, etc.)
          onPermissionGranted: () => {
            setNeedLocation( true );
            getCurrentUserPlaceName( );
          },
          // If the user does not give location permissions in any form,
          // navigate to the location picker (if granted we just continue fetching the location)
          onModalHide: ( ) => {
            if ( !hasPermissions ) navToLocationPicker( );
          },
        } )}
        {/* eslint-disable i18next/no-literal-string */}
        {/* eslint-disable react/jsx-one-expression-per-line */}
        {/* eslint-disable max-len */}
        {isDebug && (
          <View className="bg-deeppink text-white p-3">
            <Heading4 className="text-white">Diagnostics</Heading4>
            <Body3 className="text-white">
              Online status:
              {JSON.stringify( onlineStatus )}
            </Body3>
            <Body3 className="text-white">
              Offline status:
              {JSON.stringify( offlineStatus )}
            </Body3>
            <Body3 className="text-white">
              Lat/lng:
              {JSON.stringify( currentObservation?.latitude )}
              {JSON.stringify( currentObservation?.longitude )}
            </Body3>
            <Body3 className="text-white">
              Using offline suggestions:
              {JSON.stringify( usingOfflineSuggestions )}
            </Body3>
            <Body3 className="text-white">
              Online error:
              {JSON.stringify( onlineError?.message )}
            </Body3>
            <Body3 className="text-white">
              Offline error:
              {JSON.stringify( offlineError?.message )}
            </Body3>
          </View>
        )}
      </BottomInsetViewWrapper>
      <PreMatchLoadingScreen isLoading={suggestionsLoading} />
    </>
  );
};

export default MatchContainer;
