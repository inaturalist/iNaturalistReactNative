// Requirements for the Match screen, written as what a person sees, where
// they end up, and what gets saved. Each scenario records today's (V1)
// behavior. When V2 runs these, a different outcome has to be written down as
// an explicit V2 expectation, not discovered.
//
// Scenarios tagged [bug] in their title enforce behavior that is probably
// wrong, on purpose: fixing it should be a deliberate change to the
// expectation. A SUSPECTED BUG comment on each explains the cause.
import * as Exify from "@lodev09/react-native-exify";
import {
  act, screen, userEvent, waitFor,
} from "@testing-library/react-native";
import * as apiError from "api/error";
import { photoLibraryPhotosPath, rotatedOriginalPhotosPath } from "appConstants/paths";
import initI18next from "i18n/initI18next";
import Geocoder from "react-native-geocoder-reborn";
import { requestMultiple, RESULTS } from "react-native-permissions";
import Observation from "realmModels/Observation";
import * as useCurrentUser from "sharedHooks/useCurrentUser";
import { FIREBASE_TRACES } from "stores/createFirebaseTraceSlice";
import { SCREEN_AFTER_PHOTO_EVIDENCE } from "stores/createLayoutSlice";
import {
  UPLOAD_COMPLETE,
  UPLOAD_IN_PROGRESS,
  UPLOAD_PENDING,
} from "stores/createUploadObservationsSlice";
import useStore from "stores/useStore";
import factory from "tests/factory";
import setStoreStateLayout from "tests/helpers/setStoreStateLayout";
import setupUniqueRealm from "tests/helpers/uniqueRealm";

import { describeEachImplementation, renderMatch } from "./matchHarness";
import {
  ICONIC_TAXA,
  makeNewObservation,
  makeObservationPhoto,
  makeWorld,
  prediction,
  suggestion,
  TAXA,
} from "./matchWorld";

jest.unmock( "@react-navigation/native" );

jest.mock(
  "@react-native-community/netinfo",
  ( ) => jest.requireActual( "./mockNetInfo" ).default( ),
);

// Analytics-only experiment that runs the on-device model on 1% of online
// requests; it would make on-device call counts random
jest.mock( "sharedHooks/useSuggestions/suggestionComparisonExperiment", ( ) => ( {
  startOfflineExperimentInBackground: jest.fn( ),
} ) );

// UNIQUE REALM SETUP
const mockRealmIdentifier = __filename;
const { mockRealmModelsIndex, uniqueRealmBeforeAll, uniqueRealmAfterAll } = setupUniqueRealm(
  mockRealmIdentifier,
);
jest.mock( "realmModels/index", ( ) => mockRealmModelsIndex );
jest.mock( "providers/contexts", ( ) => {
  const originalModule = jest.requireActual( "providers/contexts" );
  const { makeRealmHooks } = jest.requireActual( "tests/helpers/uniqueRealm" );
  return {
    __esModule: true,
    ...originalModule,
    RealmContext: {
      ...originalModule.RealmContext,
      ...makeRealmHooks( __filename ),
    },
  };
} );
beforeAll( uniqueRealmBeforeAll );
afterAll( uniqueRealmAfterAll );
// /UNIQUE REALM SETUP

const world = makeWorld( );
const ALL_TAXA = Object.values( TAXA );
const realm = ( ) => global.mockRealms[mockRealmIdentifier];
const savedObservation = uuid => realm( ).objectForPrimaryKey( "Observation", uuid );

beforeAll( async ( ) => {
  await initI18next( );
  jest.useFakeTimers( );
  realm( ).write( ( ) => {
    ICONIC_TAXA.forEach( taxon => {
      realm( ).create( "Taxon", { ...taxon, isIconic: true }, "modified" );
    } );
  } );
} );

// Error logging that was told not to throw but rejected anyway, with nobody
// awaiting it. Collected here because Jest would otherwise fail the test on
// the unhandled rejection.
let unawaitedApiErrors = [];
const actualHandleError = jest.requireActual( "api/error" ).default;

beforeEach( ( ) => {
  world.reset( );
  // Online answers get cached as taxa, which changes how later offline
  // answers are named. Start every scenario with only the iconic taxa.
  realm( ).write( ( ) => {
    realm( ).delete( realm( ).objects( "Taxon" ).filtered( "isIconic != true" ) );
  } );
  unawaitedApiErrors = [];
  jest.spyOn( apiError, "default" ).mockImplementation( ( e, options ) => {
    const result = actualHandleError( e, options );
    if ( options?.throw === false ) {
      return result.catch( err => { unawaitedApiErrors.push( err ); } );
    }
    return result;
  } );
} );

afterEach( ( ) => {
  useStore.setState( { observations: [], currentObservation: null } );
} );

const actor = userEvent.setup( { advanceTimers: jest.advanceTimersByTime } );

// Imported with good coordinates already, so the screen doesn't use GPS
const observationWithLocation = ( ) => makeNewObservation( {
  latitude: 41.5,
  longitude: -93.6,
  positional_accuracy: 5,
} );

const CONFIDENT_RESULTS = [
  suggestion( TAXA.cupPlant, 95 ),
  suggestion( TAXA.compassPlant, 30 ),
  suggestion( TAXA.rosinweed, 20 ),
];

// Render, wait for the first online request, answer it, and wait for the
// screen to finish analyzing
const showMatchWith = async ( observation, results, options ) => {
  world.setObservation( observation );
  const view = renderMatch( );
  await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
  await world.respondOnline( results, options );
  await waitFor( ( ) => expect( view.impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
  return view;
};

describeEachImplementation( ( scenario, implementation ) => {
  // An expectation that differs in V2 by design
  const byVersion = ( v1, v2 ) => ( implementation === "v1"
    ? v1
    : v2 );
  const NO_ID_MESSAGE = byVersion(
    "The AI is not confident. Upload to ask the community.",
    "We weren’t able to ID that, but someone in the iNaturalist community likely can. "
      + "Choose your best guess below! Even a general ID like \"birds\" helps.",
  );

  describe( "What the AI found", ( ) => {
    scenario( "R-RESULT-01 confident species: shows it as the match with its "
      + "confidence", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You observed this species", null ),
        top: { id: TAXA.cupPlant.id, confidence: 95 },
        alternativesHeading: byVersion( "It might also be", "2 other possible matches" ),
        alternatives: [TAXA.compassPlant.id, TAXA.rosinweed.id],
        groupPicker: false,
        learnMore: "species",
      } );
    } );

    scenario( "R-RESULT-02 species between 79 and 92: says “likely”", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.cupPlant, 85 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You likely observed this species", null ),
        top: { id: TAXA.cupPlant.id, confidence: 85 },
        alternatives: [],
        alternativesHeading: null,
      } );
    } );

    scenario( "R-RESULT-03 confident genus: talks about a group, not a species", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.silphium, 96 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You observed a species in this group", null ),
        top: { id: TAXA.silphium.id, confidence: 96 },
        learnMore: "group",
      } );
    } );

    scenario( "R-RESULT-04 nothing above 78 but a common ancestor: the ancestor is the match "
      + "", async ( ) => {
      const { impl } = await showMatchWith(
        observationWithLocation( ),
        [suggestion( TAXA.compassPlant, 40 ), suggestion( TAXA.cupPlant, 50 )],
        { commonAncestor: { taxon: TAXA.silphium, score: 70 } },
      );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You likely observed a species in this group", null ),
        top: { id: TAXA.silphium.id, confidence: 70 },
        alternativesHeading: byVersion( "It might also be", "2 other possible matches" ),
        alternatives: [TAXA.cupPlant.id, TAXA.compassPlant.id],
        learnMore: "group",
      } );
    } );

    scenario( "R-RESULT-05 no results at all: asks for the group", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: NO_ID_MESSAGE,
        top: null,
        alternatives: [],
        groupPicker: true,
        learnMore: null,
      } );
    } );

    scenario( "R-RESULT-06 results but none confident and no ancestor: lists them with no match "
      + "", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.compassPlant, 40 ),
        suggestion( TAXA.cupPlant, 60 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: "The AI is not confident. It may be one of the IDs below.",
        top: null,
        alternativesHeading: "It might be one of these",
        alternatives: [TAXA.cupPlant.id, TAXA.compassPlant.id],
        groupPicker: false,
        learnMore: null,
      } );
    } );

    scenario( "R-RESULT-17 results but none confident and no ancestor: lists them with no "
      + "match, under V2's own message", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.compassPlant, 40 ),
        suggestion( TAXA.cupPlant, 60 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: "We’re not confident enough to give you an ID, but someone in the iNaturalist "
          + "community likely can.",
        top: null,
        alternatives: [TAXA.cupPlant.id, TAXA.compassPlant.id],
        learnMore: null,
      } );
    } );

    scenario( "R-RESULT-07 a human anywhere in the results: shows only human", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.cupPlant, 95 ),
        suggestion( TAXA.human, 50 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.human.id, confidence: 50 },
        alternatives: [],
      } );
    } );

    scenario( "R-RESULT-08 other suggestions are ordered by score, whatever order the API used "
      + "", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.rosinweed, 10 ),
        suggestion( TAXA.cupPlant, 95 ),
        suggestion( TAXA.compassPlant, 30 ),
      ] );
      expect( impl.read( ALL_TAXA ).alternatives ).toEqual( [
        TAXA.compassPlant.id,
        TAXA.rosinweed.id,
      ] );
    } );

    scenario( "R-RESULT-09 shows “Analyzing” until the AI answers", async ( ) => {
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      expect( impl.read( ALL_TAXA ).analyzing ).toBe( true );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
    } );
  } );

  describe( "Choosing and saving", ( ) => {
    scenario( "R-CHOOSE-01 tapping another suggestion makes it the match", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      await impl.chooseAlternative( actor, TAXA.compassPlant );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.compassPlant.id ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You may have observed this species", null ),
        top: { id: TAXA.compassPlant.id, confidence: 30 },
        alternatives: [TAXA.cupPlant.id, TAXA.rosinweed.id],
      } );
    } );

    scenario( "R-SAVE-01 save keeps the match as an ID from the AI and leaves to My Observations "
      + "", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, CONFIDENT_RESULTS );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: TAXA.cupPlant.id },
        owners_identification_from_vision: true,
      } );
    } );

    scenario( "R-SAVE-02 save after choosing another suggestion keeps that one", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, CONFIDENT_RESULTS );
      await impl.chooseAlternative( actor, TAXA.rosinweed );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.rosinweed.id ) );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: TAXA.rosinweed.id },
        owners_identification_from_vision: true,
      } );
    } );

    scenario( "R-SAVE-03 save with no results and no group chosen saves without an "
      + "ID", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, [] );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      const saved = savedObservation( observation.uuid );
      expect( saved ).toBeTruthy( );
      expect( saved.taxon ).toBeFalsy( );
      expect( saved.owners_identification_from_vision ).toBe( false );
    } );

    scenario( "R-SAVE-04 choosing a group then saving saves the group, not as an AI "
      + "ID", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, [] );
      await impl.chooseGroup( actor, ICONIC_TAXA[0] );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: ICONIC_TAXA[0].id },
        owners_identification_from_vision: false,
      } );
    } );

    scenario( "R-SAVE-05 choosing from an unconfident list then saving counts as an AI "
      + "ID", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, [
        suggestion( TAXA.compassPlant, 40 ),
        suggestion( TAXA.cupPlant, 60 ),
      ] );
      await impl.chooseAlternative( actor, TAXA.compassPlant );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.compassPlant.id ) );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: TAXA.compassPlant.id },
        owners_identification_from_vision: true,
      } );
    } );

    scenario( "R-SAVE-06 discard saves nothing and leaves to My Observations", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, CONFIDENT_RESULTS );
      await impl.pressDiscard( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toBeFalsy( );
    } );

    // SUSPECTED BUG: addCameraRollUris pushes into the array it finds in the
    // store, and resetObservationFlowSlice puts the same DEFAULT_STATE array
    // back, so camera-roll copies pile up for the whole app session. Every Save
    // on Match then stamps the new observation's location into the EXIF of
    // every photo the app saved to the camera roll earlier.
    scenario( "B-01 [bug] saving a second observation rewrites the location of the first one's "
      + "camera-roll photo", async ( ) => {
      const { resetObservationFlowSlice, addCameraRollUris } = useStore.getState( );
      Exify.write.mockClear( );
      try {
        // First observation: AI camera at the trailhead, saved from Match
        resetObservationFlowSlice( ); // what the AI camera button does first
        addCameraRollUris( ["ph://trailhead-photo"] ); // the camera's photo-library copy
        const first = makeNewObservation( {
          latitude: 41.5, longitude: -93.6, positional_accuracy: 5,
        } );
        const firstVisit = await showMatchWith( first, CONFIDENT_RESULTS );
        await firstVisit.impl.pressSave( actor );
        await waitFor( ( ) => expect( firstVisit.currentRoute( ).name ).toBe( "TabNavigator" ) );
        expect( Exify.write ).toHaveBeenCalledTimes( 1 );
        screen.unmount( );

        // Second observation, somewhere else
        world.reset( );
        Exify.write.mockClear( );
        resetObservationFlowSlice( );
        expect( useStore.getState( ).cameraRollUris ).toEqual( ["ph://trailhead-photo"] );
        addCameraRollUris( ["ph://summit-photo"] );
        const second = makeNewObservation( {
          latitude: 44.2, longitude: -71.3, positional_accuracy: 5,
        } );
        const secondVisit = await showMatchWith( second, CONFIDENT_RESULTS );
        await secondVisit.impl.pressSave( actor );
        await waitFor( ( ) => expect( secondVisit.currentRoute( ).name ).toBe( "TabNavigator" ) );
        expect( Exify.write ).toHaveBeenCalledTimes( 2 );
        expect( Exify.write ).toHaveBeenCalledWith( "ph://trailhead-photo", expect.objectContaining( {
          GPSLatitude: 44.2,
          GPSLongitude: -71.3,
        } ) );
      } finally {
        // The leaked array is module-level state; empty it for later scenarios
        useStore.getState( ).resetObservationFlowSlice( );
        useStore.getState( ).cameraRollUris.splice( 0 );
      }
    } );
  } );

  // MOB-1899: signed in and online, Save starts the upload. My Observations,
  // stubbed here, runs the queue once Match leaves
  describe( "Uploading on save", ( ) => {
    const signedInUser = factory( "LocalUser" );
    const completeObservation = ( ) => makeNewObservation( {
      latitude: 41.5,
      longitude: -93.6,
      positional_accuracy: 5,
      observed_on_string: "2026-12-01T10:00:00",
    } );
    // Has coordinates, so no GPS, but no date
    const observationMissingDate = observationWithLocation;

    const saveFromMatch = async observation => {
      const { impl, currentRoute } = await showMatchWith( observation, CONFIDENT_RESULTS );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toBeTruthy( );
    };

    beforeEach( ( ) => {
      jest.spyOn( useCurrentUser, "default" ).mockImplementation( ( ) => signedInUser );
      // addToUploadQueue changes the queue in place, so give each scenario its own
      useStore.setState( {
        uploadQueue: [],
        uploadStatus: UPLOAD_PENDING,
        abortController: null,
        totalToolbarIncrements: 0,
      } );
    } );

    afterEach( ( ) => {
      jest.mocked( useCurrentUser.default ).mockRestore( );
      setStoreStateLayout( {} );
      useStore.setState( {
        uploadQueue: [],
        uploadStatus: UPLOAD_PENDING,
        abortController: null,
        totalToolbarIncrements: 0,
      } );
    } );

    scenario( "R-SAVE-11 signed in and online: Save starts uploading the "
      + "observation", async ( ) => {
      const observation = completeObservation( );
      await saveFromMatch( observation );
      expect( useStore.getState( ) ).toMatchObject( {
        uploadQueue: [observation.uuid],
        uploadStatus: UPLOAD_IN_PROGRESS,
      } );
      expect( useStore.getState( ).totalToolbarIncrements ).toBeGreaterThan( 0 );
    } );

    scenario( "R-SAVE-12 signed in but the connection dropped: Save only saves", async ( ) => {
      const observation = completeObservation( );
      const { impl, currentRoute } = await showMatchWith( observation, CONFIDENT_RESULTS );
      act( ( ) => global.mockNetwork.set( { isConnected: false, isInternetReachable: false } ) );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toBeTruthy( );
      expect( useStore.getState( ) ).toMatchObject( {
        uploadQueue: [],
        uploadStatus: UPLOAD_PENDING,
      } );
    } );

    scenario( "R-SAVE-13 signed out: Save only saves", async ( ) => {
      jest.mocked( useCurrentUser.default ).mockImplementation( ( ) => null );
      await saveFromMatch( completeObservation( ) );
      expect( useStore.getState( ) ).toMatchObject( {
        uploadQueue: [],
        uploadStatus: UPLOAD_PENDING,
      } );
    } );

    scenario( "R-SAVE-14 default mode, date or location missing: Save only saves, like "
      + "sync", async ( ) => {
      await saveFromMatch( observationMissingDate( ) );
      expect( useStore.getState( ) ).toMatchObject( {
        uploadQueue: [],
        uploadStatus: UPLOAD_PENDING,
      } );
    } );

    scenario( "R-SAVE-15 advanced mode with Match chosen, date or location missing: Save uploads, "
      + "like sync", async ( ) => {
      setStoreStateLayout( {
        isDefaultMode: false,
        screenAfterPhotoEvidence: SCREEN_AFTER_PHOTO_EVIDENCE.MATCH,
      } );
      const observation = observationMissingDate( );
      await saveFromMatch( observation );
      expect( useStore.getState( ) ).toMatchObject( {
        uploadQueue: [observation.uuid],
        uploadStatus: UPLOAD_IN_PROGRESS,
      } );
    } );

    scenario( "R-SAVE-16 with an upload already running: Save queues behind it without "
      + "restarting it", async ( ) => {
      const runningUpload = new AbortController( );
      useStore.setState( {
        uploadQueue: ["already-uploading"],
        uploadStatus: UPLOAD_IN_PROGRESS,
        abortController: runningUpload,
      } );
      const observation = completeObservation( );
      await saveFromMatch( observation );
      expect( useStore.getState( ) ).toMatchObject( {
        uploadQueue: [observation.uuid, "already-uploading"],
        uploadStatus: UPLOAD_IN_PROGRESS,
      } );
      expect( useStore.getState( ).abortController ).toBe( runningUpload );
    } );

    scenario( "R-SAVE-17 with an upload that finishes during the save: Save starts "
      + "uploading the observation", async ( ) => {
      useStore.setState( {
        uploadQueue: ["already-uploading"],
        uploadStatus: UPLOAD_IN_PROGRESS,
        abortController: new AbortController( ),
      } );
      const saveLocally = Observation.saveLocalObservationForUpload;
      const saveSpy = jest.spyOn( Observation, "saveLocalObservationForUpload" )
        .mockImplementation( ( ...args ) => {
          useStore.setState( { uploadQueue: [], uploadStatus: UPLOAD_COMPLETE } );
          return saveLocally( ...args );
        } );
      const observation = completeObservation( );
      await saveFromMatch( observation );
      saveSpy.mockRestore( );
      expect( useStore.getState( ) ).toMatchObject( {
        uploadQueue: [observation.uuid],
        uploadStatus: UPLOAD_IN_PROGRESS,
      } );
    } );
  } );

  describe( "Leaving to other screens", ( ) => {
    scenario( "R-NAV-01 “Learn more” opens the match's taxon page", async ( ) => {
      const { impl, currentRoute } = await showMatchWith(
        observationWithLocation( ),
        CONFIDENT_RESULTS,
      );
      await impl.pressLearnMore( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TaxonDetails" ) );
      expect( currentRoute( ).params ).toMatchObject( { id: TAXA.cupPlant.id } );
    } );

    scenario( "R-NAV-02 “Learn more” after choosing another suggestion opens that "
      + "one", async ( ) => {
      const { impl, currentRoute } = await showMatchWith(
        observationWithLocation( ),
        CONFIDENT_RESULTS,
      );
      await impl.chooseAlternative( actor, TAXA.compassPlant );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.compassPlant.id ) );
      await impl.pressLearnMore( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TaxonDetails" ) );
      expect( currentRoute( ).params ).toMatchObject( { id: TAXA.compassPlant.id } );
    } );

    scenario( "R-NAV-03 edit opens ObsEdit with the match filled in as an AI ID", async ( ) => {
      const { impl, currentRoute } = await showMatchWith(
        observationWithLocation( ),
        CONFIDENT_RESULTS,
      );
      await impl.pressEdit( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "ObsEdit" ) );
      expect( currentRoute( ).params ).toMatchObject( { lastScreen: "Match" } );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        taxon: { id: TAXA.cupPlant.id },
        owners_identification_from_vision: true,
      } );
    } );
  } );

  describe( "Network", ( ) => {
    scenario( "R-NET-01 offline from the start: uses the on-device model and never calls the API "
      + "", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [
        prediction( TAXA.cupPlant, 95 ),
        prediction( TAXA.compassPlant, 30 ),
      ] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( world.onlineCalls( ) ).toHaveLength( 0 );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You observed this species", null ),
        // Never seen before, so only the scientific name is known
        top: { id: TAXA.cupPlant.id, confidence: 95, showsCommonName: false },
        alternatives: [TAXA.compassPlant.id],
        learnMore: null,
      } );
    } );

    scenario( "R-NET-02 offline and the on-device model finds nothing: asks for the "
      + "group", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: NO_ID_MESSAGE,
        top: null,
        groupPicker: true,
      } );
    } );

    scenario( "R-NET-03 API slower than 5 seconds: falls back to the on-device "
      + "model", async ( ) => {
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.advance( 5_000 );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.compassPlant.id } );
    } );

    scenario( "R-NET-04 API answers after the fallback: the on-device answer stays", async ( ) => {
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.advance( 5_000 );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await world.respondOnline( CONFIDENT_RESULTS, { call: 0 } );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.compassPlant.id } );
    } );

    scenario( "R-NET-05 [bug] API errors (500): tries 3 times over about 4 seconds, then uses the "
      + "on-device model", async ( ) => {
      world.onlineAlwaysFails( 500 );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await world.advance( 2_500 );
      expect( world.onlineCalls( ) ).toHaveLength( 2 );
      expect( world.offlineCalls( ) ).toHaveLength( 0 );
      expect( impl.read( ALL_TAXA ).analyzing ).toBe( true );
      await world.advance( 2_000 );
      expect( world.onlineCalls( ) ).toHaveLength( 3 );
      expect( world.offlineCalls( ) ).toHaveLength( 1 );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.compassPlant.id },
        learnMore: "species",
      } );
      // SUSPECTED BUG: each failed attempt starts error logging that rejects
      // with nobody waiting on it (reactQueryRetry → handleError)
      expect( unawaitedApiErrors ).toHaveLength( 3 );
    } );

    scenario( "R-NET-05b API down (503): uses the on-device model right away, no "
      + "retries", async ( ) => {
      world.onlineAlwaysFails( 503 );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      expect( world.onlineCalls( ) ).toHaveLength( 1 );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.compassPlant.id } );
      expect( unawaitedApiErrors ).toHaveLength( 0 );
    } );

    scenario( "R-NET-06 connection drops while the API is working: falls back right "
      + "away", async ( ) => {
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.setNetwork( false );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.compassPlant.id },
        learnMore: null,
      } );
    } );

    scenario( "R-NET-07 offline and the on-device model fails: asks for the group", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.failOffline( );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        crashed: false,
        top: null,
        groupPicker: true,
      } );
    } );

    scenario( "R-NET-08 connection drops while a result is showing: the result "
      + "stays", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      await world.setNetwork( false );
      await world.advance( 1_000 );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        analyzing: false,
        top: { id: TAXA.cupPlant.id },
      } );
      expect( world.offlineCalls( ) ).toHaveLength( 0 );
      await world.setNetwork( true );
      await world.advance( 1_000 );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.cupPlant.id } );
      expect( world.onlineCalls( ) ).toHaveLength( 1 );
    } );

    scenario( "R-NET-09 offline: names come from taxa the app has seen before", async ( ) => {
      realm( ).write( ( ) => {
        realm( ).create( "Taxon", {
          id: TAXA.cupPlant.id,
          name: TAXA.cupPlant.name,
          preferred_common_name: TAXA.cupPlant.preferred_common_name,
          rank: TAXA.cupPlant.rank,
          rank_level: TAXA.cupPlant.rank_level,
        }, "modified" );
      } );
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( {
        id: TAXA.cupPlant.id,
        showsCommonName: true,
      } );
    } );

    scenario( "B-02 after a slow first answer, the online answer asked for with the GPS "
      + "location is used", async ( ) => {
      const observation = makeNewObservation( );
      world.setObservation( observation );
      const { impl, currentRoute } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.advance( 5_000 );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.compassPlant.id } );

      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      expect( world.onlineCalls( )[1] ).toMatchObject( { lat: 10, lng: 20 } );
      expect( impl.read( ALL_TAXA ).analyzing ).toBe( true );
      // The API answers the new request quickly and confidently
      await world.respondOnline( [suggestion( TAXA.rosinweed, 97 )], { call: 1 } );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      await world.advance( 1_000 );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.rosinweed.id } );
      // the on-device model isn't needed again
      expect( world.offlineCalls( ) ).toHaveLength( 1 );

      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: TAXA.rosinweed.id },
        latitude: 10,
        longitude: 20,
      } );
    } );
  } );

  describe( "Location", ( ) => {
    scenario( "R-LOC-01 observation already has a location: sends it with the photo, no "
      + "GPS", async ( ) => {
      await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      expect( world.onlineCalls( )[0] ).toMatchObject( { lat: 41.5, lng: -93.6 } );
      expect( world.gps.watching ).toBe( 0 );
    } );

    scenario( "R-LOC-02 new photo without location: asks the AI first, then again once GPS "
      + "answers", async ( ) => {
      const observation = makeNewObservation( );
      world.setObservation( observation );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      expect( world.onlineCalls( )[0].lat ).toBeUndefined( );
      expect( world.gps.watching ).toBe( 1 );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      expect( world.onlineCalls( )[1] ).toMatchObject( { lat: 10, lng: 20 } );
      await world.respondOnline( [suggestion( TAXA.rosinweed, 97 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.rosinweed.id ) );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        latitude: 10, longitude: 20,
      } );
    } );

    scenario( "R-LOC-03 GPS answers before the AI does: asks again with the "
      + "location", async ( ) => {
      world.setObservation( makeNewObservation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      expect( world.onlineCalls( )[1] ).toMatchObject( { lat: 10, lng: 20 } );
      await world.respondOnline( [suggestion( TAXA.rosinweed, 97 )], { call: 1 } );
      await world.respondOnline( CONFIDENT_RESULTS, { call: 0 } );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.rosinweed.id } );
    } );

    scenario( "R-LOC-04 GPS keeps improving: the location updates but the AI is only asked again "
      + "once", async ( ) => {
      world.setObservation( makeNewObservation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      await world.deliverGpsFix( { latitude: 10, longitude: 20, accuracy: 60 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      await world.respondOnline( CONFIDENT_RESULTS );
      await world.deliverGpsFix( { latitude: 11, longitude: 21, accuracy: 30 } );
      await world.deliverGpsFix( { latitude: 12, longitude: 22, accuracy: 5 } );
      await world.advance( 1_000 );
      expect( world.onlineCalls( ) ).toHaveLength( 2 );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        latitude: 12, longitude: 22,
      } );
    } );

    scenario( "R-LOC-05 connection drops while GPS is still fixing: the online answer stays until "
      + "the fix, then the on-device model runs with the location", async ( ) => {
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      await world.setNetwork( false );
      await world.advance( 1_000 );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.cupPlant.id } );
      expect( world.offlineCalls( ) ).toHaveLength( 0 );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      expect( world.offlineCalls( )[0].location ).toEqual( { latitude: 10, longitude: 20 } );
      await world.respondOffline( [prediction( TAXA.rosinweed, 92 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.rosinweed.id ) );
      // offline, so the API isn't asked again
      expect( world.onlineCalls( ) ).toHaveLength( 1 );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        latitude: 10, longitude: 20,
      } );
    } );

    scenario( "R-LOC-06 offline from the start: the GPS location is added to the "
      + "observation", async ( ) => {
      world.setNetwork( false );
      const observation = makeNewObservation( );
      world.setObservation( observation );
      const { impl, currentRoute } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( world.gps.watching ).toBe( 1 );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await world.advance( 1_000 );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        latitude: 10, longitude: 20,
      } );
      // and the on-device model runs again with it
      expect( world.offlineCalls( ).at( -1 ).location ).toEqual( { latitude: 10, longitude: 20 } );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ).latitude ).toBe( 10 );
    } );

    scenario( "R-LOC-07 no location permission: asks the AI without location and offers to add "
      + "one", async ( ) => {
      world.denyLocationPermission( );
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      expect( world.onlineCalls( )[0].lat ).toBeUndefined( );
      expect( world.gps.watching ).toBe( 0 );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        addLocationButton: true,
        locationPermissionPrompt: false,
      } );
    } );

    scenario( "R-LOC-08 add location without permission, then grant it: uses GPS and asks the AI "
      + "again", async ( ) => {
      world.denyLocationPermission( );
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      await impl.pressAddLocation( actor );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).locationPermissionPrompt ).toBe( true ) );
      requestMultiple.mockImplementationOnce( async permissions => permissions.reduce(
        ( acc, permission ) => ( { ...acc, [permission]: RESULTS.GRANTED } ),
        {},
      ) );
      await actor.press( screen.getByText( "USE LOCATION" ) );
      await waitFor( ( ) => expect( world.gps.watching ).toBe( 1 ) );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      expect( world.onlineCalls( )[1] ).toMatchObject( { lat: 10, lng: 20 } );
    } );

    scenario( "R-LOC-09 add location without permission, then close the prompt: opens the "
      + "location picker", async ( ) => {
      world.denyLocationPermission( );
      const { impl, currentRoute } = await showMatchWith(
        makeNewObservation( ),
        CONFIDENT_RESULTS,
      );
      await impl.pressAddLocation( actor );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).locationPermissionPrompt ).toBe( true ) );
      await actor.press( screen.getByTestId( "close-permission-gate" ) );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "LocationPicker" ) );
    } );

    scenario( "R-LOC-10 camera photo with an imprecise location: asks with it, then again with "
      + "a better GPS fix", async ( ) => {
      const observation = makeNewObservation( {
        latitude: 41.5,
        longitude: -93.6,
        positional_accuracy: 80,
        observationPhotos: [makeObservationPhoto(
          "photoUploads/camera.jpg",
          `${rotatedOriginalPhotosPath}/camera.jpg`,
        )],
      } );
      world.setObservation( observation );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      expect( world.onlineCalls( )[0] ).toMatchObject( { lat: 41.5, lng: -93.6 } );
      expect( world.gps.watching ).toBe( 1 );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      await world.deliverGpsFix( { latitude: 41.51, longitude: -93.61, accuracy: 5 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      expect( world.onlineCalls( )[1] ).toMatchObject( { lat: 41.51, lng: -93.61 } );
    } );

    scenario( "R-LOC-11 photo imported without a location: no GPS; “Add location” opens the "
      + "location picker", async ( ) => {
      const observation = makeNewObservation( {
        observationPhotos: [makeObservationPhoto(
          "photoUploads/gallery.jpg",
          `${photoLibraryPhotosPath}/gallery.jpg`,
        )],
      } );
      const { impl, currentRoute } = await showMatchWith( observation, CONFIDENT_RESULTS );
      expect( world.gps.watching ).toBe( 0 );
      expect( impl.read( ALL_TAXA ).addLocationButton ).toBe( true );
      await impl.pressAddLocation( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "LocationPicker" ) );
    } );

    // SUSPECTED BUG: the place name is looked up with the location from before
    // the fix that triggered it, so it is missing after one fix and one fix
    // behind after more
    scenario( "R-LOC-12 [bug] GPS answers: the place name lags one fix behind", async ( ) => {
      Geocoder.geocodePosition.mockImplementation( ( { lat } ) => Promise.resolve( [
        lat === 38.51
          ? { locality: "Fort Ross", adminArea: "CA", countryCode: "US" }
          : { locality: "Jenner", adminArea: "CA", countryCode: "US" },
      ] ) );
      await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      await world.deliverGpsFix( { latitude: 38.51, longitude: -123.24, accuracy: 30 } );
      await world.advance( 1_000 );
      expect( useStore.getState( ).currentObservation.place_guess ).toBeUndefined( );
      await world.deliverGpsFix( { latitude: 38.45, longitude: -123.12, accuracy: 5 } );
      await waitFor( ( ) => expect(
        useStore.getState( ).currentObservation.place_guess,
      ).toBe( "Fort Ross, CA, US" ) );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        latitude: 38.45, longitude: -123.12,
      } );
    } );

    scenario( "R-LOC-13 leaving Match stops GPS; coming back starts it again", async ( ) => {
      const {
        impl, currentRoute, goBack,
      } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      expect( world.gps.watching ).toBe( 1 );
      await impl.pressLearnMore( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TaxonDetails" ) );
      await goBack( );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "Match" ) );
      await waitFor( ( ) => expect( world.gps.watching ).toBe( 2 ) );
    } );

    // Opening the location picker stops Match wanting a GPS location, so coming
    // back doesn't start GPS again and replace the pick
    scenario( "B-03 GPS failed, location picked by hand: coming back keeps the "
      + "pick", async ( ) => {
      const observation = makeNewObservation( );
      const { impl, currentRoute, goBack } = await showMatchWith( observation, CONFIDENT_RESULTS );
      await world.failGps( );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).addLocationBusy ).toBe( false ) );
      await impl.pressAddLocation( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "LocationPicker" ) );
      await world.pickLocation( { latitude: 10, longitude: 20 } );
      await goBack( );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "Match" ) );
      expect( impl.read( ALL_TAXA ).map ).toBe( true );
      await world.advance( 1_000 );
      expect( world.gps.watching ).toBe( 1 );

      await world.deliverGpsFix( { latitude: 38.5, longitude: -123.2 } );
      await world.advance( 1_000 );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        latitude: 10,
        longitude: 20,
        place_guess: "Picked place",
      } );
      expect( world.onlineCalls( ) ).toHaveLength( 1 );

      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        latitude: 10,
        longitude: 20,
      } );
    } );
  } );

  describe( "Coming back and changing your mind", ( ) => {
    scenario( "R-NAV-04 back from the taxon page: same match, no new AI request", async ( ) => {
      const {
        impl, currentRoute, goBack,
      } = await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      await impl.chooseAlternative( actor, TAXA.compassPlant );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.compassPlant.id ) );
      await impl.pressLearnMore( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TaxonDetails" ) );
      await goBack( );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "Match" ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.compassPlant.id } );
      expect( world.onlineCalls( ) ).toHaveLength( 1 );
    } );

    scenario( "R-CHOOSE-02 a chosen suggestion stays chosen when GPS brings new results "
      + "that include it", async ( ) => {
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      await impl.chooseAlternative( actor, TAXA.compassPlant );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.compassPlant.id ) );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      await world.respondOnline( [
        suggestion( TAXA.rosinweed, 96 ),
        suggestion( TAXA.compassPlant, 40 ),
      ] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( {
        id: TAXA.compassPlant.id, confidence: 40,
      } );
    } );

    scenario( "R-CHOOSE-03 a chosen suggestion missing from the new GPS results stays the "
      + "match", async ( ) => {
      const observation = makeNewObservation( );
      const { impl, currentRoute } = await showMatchWith( observation, CONFIDENT_RESULTS );
      await impl.chooseAlternative( actor, TAXA.compassPlant );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.compassPlant.id ) );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      await world.respondOnline( [
        suggestion( TAXA.rosinweed, 96 ),
        suggestion( TAXA.cupPlant, 40 ),
      ] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.compassPlant.id, confidence: 30 },
        alternatives: [TAXA.rosinweed.id, TAXA.cupPlant.id],
      } );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ).taxon.id ).toBe( TAXA.compassPlant.id );
    } );

    // SUSPECTED BUG: a group the person picked goes to ObsEdit marked as the
    // AI's ID, while saving the same pick from Match marks it as theirs
    scenario( "R-NAV-05 [bug] edit after picking a group: "
      + "ObsEdit gets the group as an AI ID", async ( ) => {
      const { impl, currentRoute } = await showMatchWith( observationWithLocation( ), [] );
      await impl.chooseGroup( actor, ICONIC_TAXA[0] );
      await impl.pressEdit( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "ObsEdit" ) );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        taxon: { id: ICONIC_TAXA[0].id },
        owners_identification_from_vision: true,
      } );
    } );

    scenario( "R-CHOOSE-04 picking a different group replaces the first pick", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, [] );
      await impl.chooseGroup( actor, ICONIC_TAXA[0] );
      await impl.chooseGroup( actor, ICONIC_TAXA[1] );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: ICONIC_TAXA[1].id },
      } );
    } );

    scenario( "R-CHOOSE-05 a group picked before GPS brings results loses to the AI's "
      + "match", async ( ) => {
      const observation = makeNewObservation( );
      const { impl, currentRoute } = await showMatchWith( observation, [] );
      await impl.chooseGroup( actor, ICONIC_TAXA[1] );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).top?.id ).toBe( TAXA.cupPlant.id ) );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: TAXA.cupPlant.id },
        owners_identification_from_vision: true,
      } );
    } );

    scenario( "R-CHOOSE-06 a group picked before GPS brings results stays the person's "
      + "choice", async ( ) => {
      const observation = makeNewObservation( );
      const { impl, currentRoute } = await showMatchWith( observation, [] );
      await impl.chooseGroup( actor, ICONIC_TAXA[1] );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toBeNull( );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: ICONIC_TAXA[1].id },
        owners_identification_from_vision: false,
      } );
    } );

    scenario( "R-NAV-06 edit with an unconfident list and nothing chosen: ObsEdit has no "
      + "ID", async ( ) => {
      const { impl, currentRoute } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.compassPlant, 40 ),
      ] );
      await impl.pressEdit( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "ObsEdit" ) );
      expect( useStore.getState( ).currentObservation.taxon ).toBeFalsy( );
    } );

    scenario( "R-SAVE-07 a human match is saved as an AI ID", async ( ) => {
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, [
        suggestion( TAXA.human, 90 ),
      ] );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: TAXA.human.id },
        owners_identification_from_vision: true,
      } );
    } );

    scenario( "R-SAVE-08 save writes the observation's location into photos also saved to the "
      + "camera roll", async ( ) => {
      useStore.setState( { cameraRollUris: ["ph://camera-roll-copy"] } );
      const { impl, currentRoute } = await showMatchWith(
        observationWithLocation( ),
        CONFIDENT_RESULTS,
      );
      await impl.pressSave( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( Exify.write ).toHaveBeenCalledWith( "ph://camera-roll-copy", expect.objectContaining( {
        GPSLatitude: 41.5,
        GPSLongitude: -93.6,
      } ) );
    } );
  } );

  describe( "Requests, caching and measurement", ( ) => {
    scenario( "R-REQ-01 signed out: the AI request names the app's language", async ( ) => {
      await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      expect( world.onlineCalls( )[0] ).toMatchObject( { locale: "en" } );
    } );

    scenario( "R-REQ-02 signed in: the AI request leaves the language to the "
      + "account", async ( ) => {
      realm( ).write( ( ) => {
        realm( ).create( "User", { id: 1, login: "signedin", signedIn: true }, "modified" );
      } );
      try {
        await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
        expect( world.onlineCalls( )[0].locale ).toBeUndefined( );
      } finally {
        realm( ).write( ( ) => realm( ).delete( realm( ).objects( "User" ) ) );
      }
    } );

    scenario( "R-REQ-03 only the first photo is identified", async ( ) => {
      world.setNetwork( false );
      world.setObservation( makeNewObservation( {
        latitude: 41.5,
        longitude: -93.6,
        observationPhotos: [
          makeObservationPhoto( "photoUploads/first.jpg" ),
          makeObservationPhoto( "photoUploads/second.jpg" ),
        ],
      } ) );
      renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      expect( world.offlineCalls( )[0].uri ).toMatch( /first\.jpg$/ );
    } );

    scenario( "R-REQ-04 online results are kept on the device, so they have names offline later "
      + "", async ( ) => {
      await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      const cached = realm( ).objectForPrimaryKey( "Taxon", TAXA.compassPlant.id );
      expect( cached ).toMatchObject( { preferred_common_name: "Compass Plant" } );
    } );

    scenario( "R-REQ-05 no AI request until the location permission check finishes", async ( ) => {
      const { checkMultiple } = jest.requireMock( "react-native-permissions" );
      let finishCheck;
      checkMultiple.mockImplementationOnce( permissions => new Promise( resolve => {
        finishCheck = ( ) => resolve( permissions.reduce(
          ( acc, permission ) => ( { ...acc, [permission]: RESULTS.GRANTED } ),
          {},
        ) );
      } ) );
      world.setObservation( observationWithLocation( ) );
      renderMatch( );
      await world.advance( 2_000 );
      expect( world.onlineCalls( ) ).toHaveLength( 0 );
      await world.advance( 0 );
      finishCheck( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    } );

    scenario( "R-PERF-01 reports “AI camera to Match” once, marked online", async ( ) => {
      const stopFirebaseTrace = jest.fn( );
      useStore.setState( { stopFirebaseTrace } );
      await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      await world.advance( 500 );
      expect( stopFirebaseTrace ).toHaveBeenCalledWith(
        FIREBASE_TRACES.AI_CAMERA_TO_MATCH,
        { online: "true" },
      );
    } );

    scenario( "R-PERF-02 reports “AI camera to Match” marked offline after a "
      + "fallback", async ( ) => {
      const stopFirebaseTrace = jest.fn( );
      useStore.setState( { stopFirebaseTrace } );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.advance( 5_000 );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( stopFirebaseTrace ).toHaveBeenLastCalledWith(
        FIREBASE_TRACES.AI_CAMERA_TO_MATCH,
        { online: "false" },
      );
    } );
  } );

  describe( "Deeper: photos, map, and returning with a location", ( ) => {
    scenario( "R-PHOTO-01 tapping the observation photo opens the media viewer", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      expect( impl.read( ALL_TAXA ).mediaViewerOpen ).toBe( false );
      await impl.pressObservationPhoto( actor );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).mediaViewerOpen ).toBe( true ) );
    } );

    scenario( "R-PHOTO-02 more than one photo: shows how many", async ( ) => {
      const { impl } = await showMatchWith( makeNewObservation( {
        latitude: 41.5,
        longitude: -93.6,
        observationPhotos: [
          makeObservationPhoto( "photoUploads/first.jpg" ),
          makeObservationPhoto( "photoUploads/second.jpg" ),
          makeObservationPhoto( "photoUploads/third.jpg" ),
        ],
      } ), CONFIDENT_RESULTS );
      expect( impl.read( ALL_TAXA ).photoCount ).toBe( 3 );
    } );

    scenario( "R-MAP-01 observation with a location: shows the map, no “Add "
      + "location”", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( { map: true, addLocationButton: false } );
    } );

    scenario( "R-MAP-02 no location yet: no map, “Add location” is busy while GPS "
      + "works", async ( ) => {
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        map: false,
        addLocationButton: true,
        addLocationBusy: true,
      } );
    } );

    scenario( "R-MAP-03 GPS fails: “Add location” stops being busy and nothing is asked again "
      + "", async ( ) => {
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      await world.failGps( );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).addLocationBusy ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).addLocationButton ).toBe( true );
      expect( world.onlineCalls( ) ).toHaveLength( 1 );
    } );

    scenario( "R-RESULT-10 asking again after GPS shows “Analyzing” over the earlier "
      + "answer", async ( ) => {
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      expect( impl.read( ALL_TAXA ).analyzing ).toBe( true );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
    } );

    // SUSPECTED BUG: the button says the location gives better IDs, but a
    // location picked by hand is never sent to the AI
    scenario( "R-LOC-14 [bug] location picked by hand: the map appears but the AI isn't asked "
      + "again ", async ( ) => {
      world.denyLocationPermission( );
      const { impl, currentRoute, goBack } = await showMatchWith(
        makeNewObservation( ),
        CONFIDENT_RESULTS,
      );
      await impl.pressAddLocation( actor );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).locationPermissionPrompt ).toBe( true ) );
      await actor.press( screen.getByTestId( "close-permission-gate" ) );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "LocationPicker" ) );
      // What the location picker's Save does
      await world.pickLocation( { latitude: 10, longitude: 20 } );
      await goBack( );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "Match" ) );
      await world.advance( 1_000 );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( { map: true, addLocationButton: false } );
      expect( world.onlineCalls( ) ).toHaveLength( 1 );
    } );
  } );

  describe( "Deeper: the on-device model", ( ) => {
    scenario( "R-NET-10 offline from the start: the on-device model runs once, with the "
      + "observation's location", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      expect( world.offlineCalls( )[0] ).toMatchObject( {
        useGeomodel: true,
        location: { latitude: 41.5, longitude: -93.6 },
      } );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await world.advance( 1_000 );
      expect( world.offlineCalls( ) ).toHaveLength( 1 );
    } );

    scenario( "R-NET-10b falling back after an online attempt: the on-device model uses the "
      + "location", async ( ) => {
      world.setObservation( observationWithLocation( ) );
      renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.advance( 5_000 );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      expect( world.offlineCalls( )[0] ).toMatchObject( {
        useGeomodel: true,
        location: { latitude: 41.5, longitude: -93.6 },
      } );
    } );

    // The on-device model always sends an ancestor scoring over 78 when it has
    // predictions, at worst Life itself
    scenario( "R-NET-11 offline, nothing confident but a common ancestor: the ancestor is the "
      + "match", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline(
        [prediction( TAXA.cupPlant, 50 ), prediction( TAXA.compassPlant, 40 )],
        { commonAncestor: prediction( TAXA.silphium, 90 ) },
      );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.silphium.id, confidence: 90 },
        alternatives: [TAXA.cupPlant.id, TAXA.compassPlant.id],
      } );
    } );

    // The on-device model sends a human only when it is the top prediction by
    // more than 1.5 times the next, and then alone; any other mix with a human
    // comes back empty (as in R-NET-02)
    scenario( "R-NET-12 offline, the model's prediction is human: shows only human", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.human, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.human.id },
        alternatives: [],
      } );
    } );

    scenario( "R-NET-13 offline from the start, then the connection returns: the API isn't asked "
      + "and the on-device answer stays", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      await world.setNetwork( true );
      await world.advance( 6_000 );
      expect( world.onlineCalls( ) ).toHaveLength( 0 );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.cupPlant.id },
        learnMore: "species",
      } );
    } );

    scenario( "R-NET-16 offline from the start, then the connection returns: the API isn't asked "
      + "and online-only content waits for a retry", async ( ) => {
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      await world.setNetwork( true );
      await world.advance( 6_000 );
      expect( world.onlineCalls( ) ).toHaveLength( 0 );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: { id: TAXA.cupPlant.id },
        learnMore: null,
      } );
    } );
  } );

  describe( "Third pass: edges", ( ) => {
    scenario( "R-NAV-07 back from Match: returns to the camera and saves nothing", async ( ) => {
      const observation = observationWithLocation( );
      world.setObservation( observation );
      const { impl, currentRoute, goBack } = renderMatch( { from: "Camera" } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOnline( CONFIDENT_RESULTS );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      await goBack( );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "Camera" ) );
      expect( savedObservation( observation.uuid ) ).toBeFalsy( );
    } );

    scenario( "R-NAV-08 “Learn more” on a common-ancestor match opens the ancestor's "
      + "page", async ( ) => {
      const { impl, currentRoute } = await showMatchWith(
        observationWithLocation( ),
        [suggestion( TAXA.cupPlant, 50 )],
        { commonAncestor: { taxon: TAXA.silphium, score: 70 } },
      );
      await impl.pressLearnMore( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TaxonDetails" ) );
      expect( currentRoute( ).params ).toMatchObject( { id: TAXA.silphium.id } );
    } );

    scenario( "R-RESULT-11 confidence shows one decimal; wording uses the rounded "
      + "value", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.cupPlant, 92.96 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You observed this species", null ),
        top: { id: TAXA.cupPlant.id, confidence: 93 },
      } );
    } );

    scenario( "R-RESULT-12 a fractional score shows with one decimal", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.cupPlant, 85.27 ),
      ] );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { confidence: 85.3 } );
    } );

    scenario( "R-SAVE-09 discard while still analyzing: leaves, and the late answer is harmless "
      + "", async ( ) => {
      const observation = observationWithLocation( );
      world.setObservation( observation );
      const { impl, currentRoute } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      expect( impl.read( ALL_TAXA ).analyzing ).toBe( true );
      await impl.pressDiscard( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      await world.respondOnline( CONFIDENT_RESULTS );
      await world.advance( 1_000 );
      expect( savedObservation( observation.uuid ) ).toBeFalsy( );
      expect( currentRoute( ).name ).toBe( "TabNavigator" );
    } );

    scenario( "R-LOC-15 imported photo, location allowed on Match: GPS gives it the current "
      + "location", async ( ) => {
      world.denyLocationPermission( );
      const observation = makeNewObservation( {
        observationPhotos: [makeObservationPhoto(
          "photoUploads/old.jpg",
          `${photoLibraryPhotosPath}/old.jpg`,
        )],
      } );
      const { impl } = await showMatchWith( observation, CONFIDENT_RESULTS );
      expect( world.gps.watching ).toBe( 0 );
      await impl.pressAddLocation( actor );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).locationPermissionPrompt ).toBe( true ) );
      requestMultiple.mockImplementationOnce( async permissions => permissions.reduce(
        ( acc, permission ) => ( { ...acc, [permission]: RESULTS.GRANTED } ),
        {},
      ) );
      await actor.press( screen.getByText( "USE LOCATION" ) );
      await waitFor( ( ) => expect( world.gps.watching ).toBe( 1 ) );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      expect( useStore.getState( ).currentObservation ).toMatchObject( {
        latitude: 10, longitude: 20,
      } );
    } );

    scenario( "R-PERF-03 offline from the start: reports “AI camera to Match” marked "
      + "offline", async ( ) => {
      const stopFirebaseTrace = jest.fn( );
      useStore.setState( { stopFirebaseTrace } );
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( stopFirebaseTrace ).toHaveBeenLastCalledWith(
        FIREBASE_TRACES.AI_CAMERA_TO_MATCH,
        { online: "false" },
      );
    } );

    scenario( "R-PERF-04 connection drops while the API is working: reports “AI camera to "
      + "Match” marked offline", async ( ) => {
      const stopFirebaseTrace = jest.fn( );
      useStore.setState( { stopFirebaseTrace } );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.setNetwork( false );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( stopFirebaseTrace ).toHaveBeenLastCalledWith(
        FIREBASE_TRACES.AI_CAMERA_TO_MATCH,
        { online: "false" },
      );
    } );
  } );

  describe( "Fourth pass: boundaries and stale data", ( ) => {
    scenario( "R-RESULT-13 the match threshold is strictly above 78", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.cupPlant, 78 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        top: null,
        alternatives: [TAXA.cupPlant.id],
      } );
    } );

    scenario( "R-RESULT-13b a score just above 78 is a match, shown as 78%", async ( ) => {
      const { impl } = await showMatchWith( observationWithLocation( ), [
        suggestion( TAXA.cupPlant, 78.04 ),
      ] );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: byVersion( "You likely observed this species", null ),
        top: { id: TAXA.cupPlant.id, confidence: 78 },
      } );
    } );

    scenario( "R-RESULT-14 no results but a common ancestor: treated as no results", async ( ) => {
      const { impl } = await showMatchWith(
        observationWithLocation( ),
        [],
        { commonAncestor: { taxon: TAXA.silphium, score: 70 } },
      );
      expect( impl.read( ALL_TAXA ) ).toMatchObject( {
        verdict: NO_ID_MESSAGE,
        top: null,
        groupPicker: true,
      } );
    } );

    // The API's taxa are saved before the answer is shown, so the stored taxon
    // merged over it is already the fresh one
    scenario( "R-RESULT-15 the fresh name from the API beats one stored on the "
      + "device", async ( ) => {
      realm( ).write( ( ) => {
        realm( ).create( "Taxon", {
          id: TAXA.cupPlant.id,
          name: TAXA.cupPlant.name,
          preferred_common_name: "Old Cached Name",
          rank: "species",
          rank_level: 10,
        }, "modified" );
      } );
      await showMatchWith( observationWithLocation( ), CONFIDENT_RESULTS );
      await world.advance( 2_000 );
      const cached = screen.queryAllByText( "Old Cached Name" ).length > 0;
      const fresh = screen.queryAllByText( "Cup Plant" ).length > 0;
      expect( { cached, fresh } ).toEqual( { cached: false, fresh: true } );
      expect( realm( ).objectForPrimaryKey( "Taxon", TAXA.cupPlant.id ) ).toMatchObject( {
        preferred_common_name: "Cup Plant",
      } );
    } );

    scenario( "R-LOC-17 a GPS position more than a minute old is ignored", async ( ) => {
      await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      await world.deliverGpsFix( { latitude: 10, longitude: 20, ageMs: 61_000 } );
      await world.advance( 1_000 );
      expect( useStore.getState( ).currentObservation.latitude ).toBeUndefined( );
      expect( world.onlineCalls( ) ).toHaveLength( 1 );
    } );

    scenario( "R-LOC-18 location previously denied and blocked: the prompt points to "
      + "settings", async ( ) => {
      world.blockLocationPermission( );
      const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
      expect( world.gps.watching ).toBe( 0 );
      await impl.pressAddLocation( actor );
      await waitFor( ( ) => expect(
        screen.getByText( /previously denied location permissions/ ),
      ).toBeVisible( ) );
    } );

    scenario( "R-PHOTO-03 tapping the match's representative photo opens its taxon page with "
      + "that photo", async ( ) => {
      const representativePhoto = { id: 9001, url: "https://static.example/9001/medium.jpg" };
      const taxonWithPhoto = { ...TAXA.cupPlant, representative_photo: representativePhoto };
      world.setTaxonDetails( taxonWithPhoto );
      const { currentRoute } = await showMatchWith( observationWithLocation( ), [
        suggestion( taxonWithPhoto, 95 ),
      ] );
      const photo = await screen.findByTestId( `TaxonDetails.photo.${representativePhoto.id}` );
      await actor.press( photo );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TaxonDetails" ) );
      // Surprising: with none of the taxon's own photos on the device, its
      // representative photo is passed as if it belonged to another taxon
      expect( currentRoute( ).params ).toEqual( {
        id: TAXA.cupPlant.id,
        representativePhoto: { ...representativePhoto, isRepresentativeButOtherTaxon: true },
      } );
    } );
  } );

  describe( "Fifth pass: taxa already stored on the device", ( ) => {
    const storeCupPlantWithPhoto = ( ) => realm( ).write( ( ) => {
      realm( ).create( "Taxon", {
        id: TAXA.cupPlant.id,
        name: TAXA.cupPlant.name,
        preferred_common_name: TAXA.cupPlant.preferred_common_name,
        rank: "species",
        rank_level: 10,
        ancestor_ids: [47126, TAXA.cupPlant.id],
        default_photo: { id: 501, url: "https://static.example/501/square.jpg" },
      }, "modified" );
    } );

    // SUSPECTED BUG: the photo area reads `defaultPhoto`, but stored taxa expose
    // `default_photo`, and an empty stored photo list skips the fallback anyway.
    // A taxon an online Match stored has its photo list (R-PHOTO-06), so this
    // only hits taxa stored some other way without one
    scenario( "R-PHOTO-04 [bug] offline, a stored taxon with a default photo but no taxon photos: "
      + "no taxon photo shows", async ( ) => {
      storeCupPlantWithPhoto( );
      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( {
        id: TAXA.cupPlant.id, showsCommonName: true,
      } );
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible( );
      expect( screen.queryByTestId( "TaxonDetails.photo.501" ) ).toBeNull( );
    } );

    const cupPlantWithPhotos = {
      ...TAXA.cupPlant,
      ancestor_ids: [47126, TAXA.cupPlant.id],
      representative_photo: { id: 9001, url: "https://static.example/9001/medium.jpg" },
      default_photo: { id: 501, url: "https://static.example/501/square.jpg" },
      taxon_photos: [
        { photo: { id: 601, url: "https://static.example/601/medium.jpg" } },
        { photo: { id: 602, url: "https://static.example/602/medium.jpg" } },
        { photo: { id: 603, url: "https://static.example/603/medium.jpg" } },
      ],
    };
    const shownTaxonPhotos = ( ) => screen.queryAllByTestId( /^TaxonDetails\.photo\.\d+$/ )
      .map( el => el.props.testID.split( "." ).pop( ) );

    scenario( "R-PHOTO-05 online with a representative, a default and 3 taxon photos: the "
      + "representative first, then taxon photos, 3 in all", async ( ) => {
      world.setTaxonDetails( cupPlantWithPhotos );
      await showMatchWith( observationWithLocation( ), [suggestion( cupPlantWithPhotos, 95 )] );
      await screen.findByTestId( "TaxonDetails.photo.9001" );
      expect( shownTaxonPhotos( ) ).toEqual( ["9001", "601", "602"] );
      // The taxon photos are also stored for later
      const stored = realm( ).objectForPrimaryKey( "Taxon", TAXA.cupPlant.id );
      expect( stored.taxonPhotos ).toHaveLength( 3 );
    } );

    scenario( "R-PHOTO-06 offline, a taxon an earlier online Match stored: its taxon photos "
      + "show", async ( ) => {
      await showMatchWith( observationWithLocation( ), [suggestion( cupPlantWithPhotos, 95 )] );
      screen.unmount( );

      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( shownTaxonPhotos( ) ).toEqual( ["601", "602", "603"] );
    } );

    scenario( "R-PHOTO-07 offline, a taxon an earlier online Match stored: only the "
      + "observation's photo shows", async ( ) => {
      world.setTaxonDetails( cupPlantWithPhotos );
      await showMatchWith( observationWithLocation( ), [suggestion( cupPlantWithPhotos, 95 )] );
      await screen.findByTestId( "TaxonDetails.photo.601" );
      screen.unmount( );

      world.setNetwork( false );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible( );
      expect( shownTaxonPhotos( ) ).toEqual( [] );
    } );

    scenario( "R-SAVE-10 with a stored copy of the taxon, Edit still gets the API's copy, "
      + "readable after the re-save", async ( ) => {
      storeCupPlantWithPhoto( );
      const cupPlantFromApi = {
        ...TAXA.cupPlant,
        ancestor_ids: [47126, TAXA.cupPlant.id],
        default_photo: { id: 501, url: "https://static.example/501/square.jpg" },
      };
      const observation = observationWithLocation( );
      const { impl, currentRoute } = await showMatchWith( observation, [
        suggestion( cupPlantFromApi, 95 ),
      ] );
      await impl.pressEdit( actor );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "ObsEdit" ) );
      // The API's plain copy, still readable after the stored taxon was re-saved
      expect( useStore.getState( ).currentObservation.taxon.default_photo.url )
        .toBe( "https://static.example/501/square.jpg" );
    } );
  } );

  describe( "Sixth pass", ( ) => {
    scenario( "R-RESULT-16 the AI camera's own guess isn't shown while Match "
      + "analyzes", async ( ) => {
      useStore.setState( {
        aICameraSuggestion: suggestion( TAXA.cupPlant, 90 ),
      } );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      expect( impl.read( ALL_TAXA ).analyzing ).toBe( true );
      expect( screen.queryAllByText( "Cup Plant" ) ).toHaveLength( 0 );
    } );

    scenario( "R-LOC-19 blocked location, open Settings from the prompt, allow, come back: GPS "
      + "starts", async ( ) => {
      const { AppState } = jest.requireActual( "react-native" );
      const originalState = AppState.currentState;
      AppState.currentState = "active";
      // Only listeners added in this scenario; earlier ones belong to unmounted screens
      const listenersBefore = AppState.addEventListener.mock.calls.length;
      try {
        world.blockLocationPermission( );
        const { impl } = await showMatchWith( makeNewObservation( ), CONFIDENT_RESULTS );
        await impl.pressAddLocation( actor );
        await waitFor( ( ) => expect(
          screen.getByText( /previously denied location permissions/ ),
        ).toBeVisible( ) );
        const { checkMultiple } = jest.requireMock( "react-native-permissions" );
        checkMultiple.mockImplementation( async permissions => permissions.reduce(
          ( acc, permission ) => ( { ...acc, [permission]: RESULTS.GRANTED } ),
          {},
        ) );
        const changeHandlers = AppState.addEventListener.mock.calls
          .slice( listenersBefore )
          .filter( ( [event] ) => event === "change" )
          .map( ( [, handler] ) => handler );
        await world.advance( 0 );
        await act( async ( ) => {
          await Promise.all( changeHandlers.map( handler => handler( "background" ) ) );
        } );
        await act( async ( ) => {
          await Promise.all( changeHandlers.map( handler => handler( "active" ) ) );
        } );
        await waitFor( ( ) => expect( world.gps.watching ).toBe( 1 ) );
        await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
        await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      } finally {
        AppState.currentState = originalState;
      }
    } );

    scenario( "R-NET-15 the API answers with an empty response", async ( ) => {
      const { computervision } = jest.requireMock( "inaturalistjs" );
      computervision.score_image.mockImplementation( async ( ) => undefined );
      world.setObservation( observationWithLocation( ) );
      const { impl } = renderMatch( );
      await world.advance( 4_500 );
      // Same as an error: 3 tries, then the on-device model
      expect( world.onlineCalls( ) ).toHaveLength( 3 );
      expect( world.offlineCalls( ) ).toHaveLength( 1 );
      await world.respondOffline( [prediction( TAXA.compassPlant, 90 )] );
      await waitFor( ( ) => expect( impl.read( ALL_TAXA ).analyzing ).toBe( false ) );
      expect( impl.read( ALL_TAXA ).top ).toMatchObject( { id: TAXA.compassPlant.id } );
      // The same unawaited logging as R-NET-05
      expect( unawaitedApiErrors ).toHaveLength( 3 );
    } );
  } );
} );
