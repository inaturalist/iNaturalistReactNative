import "tests/helpers/mockMortalForIntegration";

import {
  screen,
  userEvent,
  waitFor,
  within,
} from "@testing-library/react-native";
import initI18next from "i18n/initI18next";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import { SCREEN_AFTER_PHOTO_EVIDENCE } from "stores/createLayoutSlice";
import { navigateToSoundRecorderFromMyObs } from "tests/helpers/addObsBottomSheet";
import { renderApp } from "tests/helpers/render";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import setStoreStateLayout from "tests/helpers/setStoreStateLayout";
import setupUniqueRealm from "tests/helpers/uniqueRealm";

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
  return {
    __esModule: true,
    ...originalModule,
    RealmContext: {
      ...originalModule.RealmContext,
      useRealm: ( ) => global.mockRealms[mockRealmIdentifier],
      useQuery: ( ) => [],
    },
  };
} );
beforeAll( uniqueRealmBeforeAll );
afterAll( uniqueRealmAfterAll );
// /UNIQUE REALM SETUP

beforeAll( async () => {
  await initI18next();
  setStoreStateLayout( {
    isAllAddObsOptionsMode: true,
  } );
} );

describe( "SoundRecorder navigation", ( ) => {
  const actor = userEvent.setup( );
  global.withAnimatedTimeTravelEnabled( { skipFakeTimers: true } );

  describe( "from MyObs with advanced user layout", ( ) => {
    beforeEach( ( ) => {
      setStoreStateLayout( {
        isDefaultMode: false,
        isAllAddObsOptionsMode: true,
      } );
    } );

    it( "should return to MyObs when close button tapped", async ( ) => {
      renderApp( );
      await navigateToSoundRecorderFromMyObs( );
      const mediaNavButtons = await screen.findByTestId( "MediaNavButtons" );
      const closeButton = await within( mediaNavButtons ).findByLabelText( "Close" );
      await actor.press( closeButton );
      await waitFor( ( ) => {
        expect( screen.getByText( /Use iNaturalist to identify/ ) ).toBeVisible( );
      } );
    } );
  } );

  // a new sound observation goes to Match V2 wherever the camera
  // would go to Match
  describe( "after recording a sound", ( ) => {
    const recordAndConfirm = async ( ) => {
      renderApp( );
      await navigateToSoundRecorderFromMyObs( );
      await actor.press( await screen.findByLabelText( "Record" ) );
      await actor.press( await screen.findByLabelText( "Stop" ) );
      await actor.press( await screen.findByLabelText( "View suggestions" ) );
    };

    const matchV2NoIdTooltip = ( ) => screen.findByTestId( "MatchV2.module.noIdTooltip" );

    afterEach( ( ) => {
      setStoreStateFeatureFlags( { } );
    } );

    it( "goes to Match in default mode with Match V2 on", async ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
      setStoreStateLayout( { isDefaultMode: true, isAllAddObsOptionsMode: true } );
      await recordAndConfirm( );
      expect( await matchV2NoIdTooltip( ) ).toBeVisible( );
    } );

    it( "goes to Match when the screen after photos is Match", async ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
      setStoreStateLayout( {
        isDefaultMode: false,
        isAllAddObsOptionsMode: true,
        screenAfterPhotoEvidence: SCREEN_AFTER_PHOTO_EVIDENCE.MATCH,
      } );
      await recordAndConfirm( );
      expect( await matchV2NoIdTooltip( ) ).toBeVisible( );
    } );

    // Suggestions can't identify a sound, so it gets ObsEdit too
    it.each( [
      SCREEN_AFTER_PHOTO_EVIDENCE.OBS_EDIT,
      SCREEN_AFTER_PHOTO_EVIDENCE.SUGGESTIONS,
    ] )( "goes to ObsEdit when the screen after photos is %s", async screenAfterPhotoEvidence => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
      setStoreStateLayout( {
        isDefaultMode: false,
        isAllAddObsOptionsMode: true,
        screenAfterPhotoEvidence,
      } );
      await recordAndConfirm( );
      expect( await screen.findByText( /New Observation/ ) ).toBeVisible( );
    } );

    it( "goes to ObsEdit with Match V2 off", async ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: false } );
      setStoreStateLayout( { isDefaultMode: true, isAllAddObsOptionsMode: true } );
      await recordAndConfirm( );
      expect( await screen.findByText( /New Observation/ ) ).toBeVisible( );
    } );
  } );
} );
