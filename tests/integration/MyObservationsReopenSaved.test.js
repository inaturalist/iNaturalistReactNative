// For Match V2, Match is only for drafts. A saved observation with unsynced changes
// reopens in ObsEdit from My Observations, instead of SavedMatch or ObsDetails

import { screen, userEvent } from "@testing-library/react-native";
import Observation from "realmModels/Observation";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";
import factory from "tests/factory";
import { renderAppWithObservations } from "tests/helpers/render";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import setStoreStateLayout from "tests/helpers/setStoreStateLayout";
import setupUniqueRealm from "tests/helpers/uniqueRealm";
import { signIn, signOut } from "tests/helpers/user";

// We're explicitly testing navigation here so we want react-navigation
// working normally
jest.unmock( "@react-navigation/native" );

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

const mockUser = factory( "LocalUser" );

const makeNeverUploadedObservation = ( ) => factory( "RemoteObservation", {
  _synced_at: null,
  needsSync: jest.fn( ( ) => true ),
  wasSynced: jest.fn( ( ) => false ),
  observationPhotos: [factory( "RemoteObservationPhoto" )],
  user: mockUser,
} );

const makeUploadedObservation = ( ) => factory( "RemoteObservation", {
  observationPhotos: [factory( "RemoteObservationPhoto" )],
  user: mockUser,
} );

// Stores an uploaded observation, then edits it locally, as if it was saved offline
const storeUploadedObservationWithUnsyncedChanges = observation => {
  const realm = global.mockRealms[__filename];
  Observation.upsertRemoteObservations( [observation], realm );
  realm.write( ( ) => {
    const stored = realm.objectForPrimaryKey( "Observation", observation.uuid );
    stored._updated_at = new Date( stored._synced_at.getTime( ) + 1000 );
  } );
};

const initialStoreState = useStore.getState( );

const actor = userEvent.setup( );

const tapGridItem = async observation => {
  await actor.press(
    await screen.findByTestId( `MyObservations.obsGridItem.${observation.uuid}` ),
  );
};

beforeAll( ( ) => {
  // userEvent recommends fake timers
  jest.useFakeTimers( );
} );

beforeEach( async ( ) => {
  useStore.setState( initialStoreState, true );
  setStoreStateLayout( {
    isDefaultMode: true,
    isAllAddObsOptionsMode: false,
    // The one-observation card is a one-time modal; these tests tap the grid behind it
    shownOnce: { "first-observation": true },
  } );
  await signIn( mockUser, { realm: global.mockRealms[__filename] } );
} );

afterEach( async ( ) => {
  await signOut( { realm: global.mockRealms[__filename] } );
} );

describe( "Reopening a saved observation from My Observations in Default mode", ( ) => {
  describe( "with Match V2 on", ( ) => {
    beforeEach( ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
    } );

    it( "opens ObsEdit for an observation that was never uploaded", async ( ) => {
      const observation = makeNeverUploadedObservation( );
      await renderAppWithObservations( [observation], __filename );

      await tapGridItem( observation );

      expect( await screen.findByTestId( "obs-edit" ) ).toBeVisible( );
      expect( screen.queryByTestId( "SavedMatch.container" ) ).toBeNull( );
    } );

    it( "opens ObsDetails for an uploaded observation", async ( ) => {
      const observation = makeUploadedObservation( );
      await renderAppWithObservations( [observation], __filename );

      await tapGridItem( observation );

      expect( await screen.findByTestId( "ObsDetails.container" ) ).toBeVisible( );
      expect( screen.queryByTestId( "obs-edit" ) ).toBeNull( );
    } );

    it( "opens ObsEdit for an uploaded observation with unsynced changes", async ( ) => {
      const observation = makeUploadedObservation( );
      storeUploadedObservationWithUnsyncedChanges( observation );
      // Remote upserts skip observations with unsynced changes, so this keeps the local edit
      await renderAppWithObservations( [observation], __filename );

      await tapGridItem( observation );

      expect( await screen.findByTestId( "obs-edit" ) ).toBeVisible( );
      expect( screen.queryByTestId( "ObsDetails.container" ) ).toBeNull( );
    } );

    it( "opens ObsEdit from the first-observation card", async ( ) => {
      setStoreStateLayout( { isDefaultMode: true, shownOnce: {} } );
      const observation = makeNeverUploadedObservation( );
      await renderAppWithObservations( [observation], __filename );

      await actor.press( await screen.findByTestId( "PivotCardGridItem" ) );

      expect( await screen.findByTestId( "obs-edit" ) ).toBeVisible( );
      expect( screen.queryByTestId( "SavedMatch.container" ) ).toBeNull( );
    } );
  } );

  describe( "with Match V2 off", ( ) => {
    beforeEach( ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: false } );
    } );

    it( "opens SavedMatch for an observation that was never uploaded", async ( ) => {
      const observation = makeNeverUploadedObservation( );
      await renderAppWithObservations( [observation], __filename );

      await tapGridItem( observation );

      expect( await screen.findByTestId( "SavedMatch.container" ) ).toBeVisible( );
      expect( screen.queryByTestId( "obs-edit" ) ).toBeNull( );
    } );
  } );
} );
