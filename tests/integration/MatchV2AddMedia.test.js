// Adding media from Match V2 (MOB-2153), through the real navigators, camera,
// photo library and sound recorder
import "tests/helpers/mockMortalForIntegration";

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import * as Exify from "@lodev09/react-native-exify";
import {
  createNavigationContainerRef,
  DefaultTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  act, render, screen, userEvent, waitFor, within,
} from "@testing-library/react-native";
import App from "components/App";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import { Button } from "components/SharedComponents";
import initI18next from "i18n/initI18next";
import inatjs from "inaturalistjs";
import INatPaperProvider from "providers/INatPaperProvider";
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as rnImagePicker from "react-native-image-picker";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";
import {
  mockInteractionManagerRunAfterInteractions,
  navigateToPhotoImporterFromMyObs,
  navigateToSoundRecorderFromMyObs,
} from "tests/helpers/addObsBottomSheet";
import faker from "tests/helpers/faker";
import { queryClient } from "tests/helpers/render";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import setStoreStateLayout from "tests/helpers/setStoreStateLayout";
import setupUniqueRealm from "tests/helpers/uniqueRealm";

import {
  makeWorld, suggestion, TAXA, taxaResponse,
} from "./MatchRequirements/matchWorld";

jest.unmock( "@react-navigation/native" );

jest.mock(
  "@react-native-community/netinfo",
  ( ) => jest.requireActual( "./MatchRequirements/mockNetInfo" ).default( ),
);

jest.mock( "sharedHooks/useSuggestions/suggestionComparisonExperiment", ( ) => ( {
  startOfflineExperimentInBackground: jest.fn( ),
} ) );

jest.mock( "react-native-image-picker", ( ) => ( { launchImageLibrary: jest.fn( ) } ) );

jest.mock( "sharedHelpers/fetchAccurateUserLocation", ( ) => ( {
  __esModule: true,
  default: jest.fn( async ( ) => null ),
} ) );

// The no ID layout's add media module isn't built yet (MOB-2021), so give it a
// button that uses the action the way that module will
const MockAddMoreMedia = ( ) => {
  const { actions } = useMatchV2( );
  return <Button text="Add" onPress={actions.addMedia} testID="MockAddMoreMedia" />;
};
jest.mock( "components/Match/V2/modules/AddMoreMedia", ( ) => ( {
  __esModule: true,
  default: {
    key: "addMoreMedia",
    isVisible: state => state.kind === "noId",
    // Read when it renders, since jest hoists this mock above MockAddMoreMedia
    get Component( ) { return MockAddMoreMedia; },
  },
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
const actor = userEvent.setup( { advanceTimers: jest.advanceTimersByTime } );

const pickPhotos = count => rnImagePicker.launchImageLibrary.mockResolvedValueOnce( {
  assets: Array.from( { length: count }, ( ) => ( {
    uri: faker.image.url( ),
    fileName: `${faker.string.uuid( )}.jpg`,
  } ) ),
} );

// renderApp, with a ref to read the navigation state from
const navigationRef = createNavigationContainerRef( );
const theme = {
  ...DefaultTheme,
  fonts: { regular: { fontFamily: "System", fontWeight: "normal" } },
};
const renderApp = ( ) => render(
  <QueryClientProvider client={queryClient}>
    <INatPaperProvider>
      <GestureHandlerRootView className="flex-1">
        <BottomSheetModalProvider>
          <NavigationContainer ref={navigationRef} theme={theme}>
            <App />
          </NavigationContainer>
        </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </INatPaperProvider>
  </QueryClientProvider>,
);

// The innermost stack, bottom first
const stack = ( ) => {
  const root = navigationRef.getRootState( );
  return root.routes[root.index].state.routes;
};
const matchIsShown = ( ) => waitFor( ( ) => {
  expect( navigationRef.getCurrentRoute( ).name ).toBe( "Match" );
}, { timeout: 5_000 } );
const currentObservation = ( ) => useStore.getState( ).currentObservation;

beforeAll( async ( ) => {
  await initI18next( );
  jest.useFakeTimers( );
  mockInteractionManagerRunAfterInteractions( );
} );

beforeEach( ( ) => {
  world.reset( );
  queryClient.clear( );
  setStoreStateLayout( { isDefaultMode: true, isAllAddObsOptionsMode: true } );
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
  rnImagePicker.launchImageLibrary.mockReset( );
  inatjs.taxa.fetch.mockResolvedValue( taxaResponse( [TAXA.silphium] ) );
} );

afterEach( ( ) => {
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: null } );
} );

const OTHER_MATCH = `MatchV2.alternative.${TAXA.compassPlant.id}`;

// Arrives on Match with one imported photo identified to genus, and closes the
// other matches, which start open. Only this Match instance knows they're closed
const showGenusMatchWithOthersClosed = async ( ) => {
  pickPhotos( 1 );
  renderApp( );
  await navigateToPhotoImporterFromMyObs( );
  await matchIsShown( );
  await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
  await world.respondOnline( [
    suggestion( TAXA.silphium, 95 ),
    suggestion( TAXA.compassPlant, 30 ),
  ] );
  await screen.findByTestId( OTHER_MATCH );
  await actor.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
  expect( screen.queryByTestId( OTHER_MATCH ) ).toBeNull( );
};

const ADD_MORE_MEDIA = "MatchV2.higherRankPrompt.addMoreMedia";
const openFromSheet = async ( label, buttonTestID = ADD_MORE_MEDIA ) => {
  await actor.press( await screen.findByTestId( buttonTestID ) );
  const sheet = await screen.findByTestId( "AddEvidenceSheet" );
  await actor.press( within( sheet ).getByLabelText( label ) );
  await world.advance( 1_000 );
};

const recordSound = async ( ) => {
  await actor.press( await screen.findByLabelText( "Record" ) );
  await actor.press( await screen.findByLabelText( "Stop" ) );
  await actor.press( await screen.findByLabelText( "View suggestions" ) );
};

const expectSameMatch = async routesBefore => {
  await matchIsShown( );
  expect( stack( ).map( route => route.key ) ).toEqual( routesBefore );
  expect( screen.getByTestId( `MatchV2.taxon.${TAXA.silphium.id}` ) ).toBeVisible( );
  expect( screen.queryByTestId( OTHER_MATCH ) ).toBeNull( );
  expect( screen.queryByTestId( "AddEvidenceSheet" ) ).toBeNull( );
  expect( world.onlineCalls( ) ).toHaveLength( 1 );
};

describe( "adding media on Match V2", ( ) => {
  const add = {
    Camera: async ( ) => {
      await actor.press( await screen.findByLabelText( /Take photo/ ) );
      await actor.press( await screen.findByLabelText( "View suggestions" ) );
    },
    "Bulk importer": async ( ) => undefined,
    "Sound recorder": recordSound,
  };

  it.each( [
    ["Camera", 2],
    ["Bulk importer", 3],
    ["Sound recorder", 2],
  ] )( "returns to the same Match with the new media from %s", async ( label, mediaCount ) => {
    await showGenusMatchWithOthersClosed( );
    const routesBefore = stack( ).map( route => route.key );
    if ( label === "Bulk importer" ) pickPhotos( 2 );
    await openFromSheet( label );
    await add[label]( );
    await expectSameMatch( routesBefore );
    expect( within( await screen.findByTestId( "photo-count" ) ).getByText( `${mediaCount}` ) )
      .toBeVisible( );
  } );

  it.each( [
    ["Camera"],
    ["Bulk importer"],
    ["Sound recorder"],
  ] )( "returns to the same Match when %s is closed without adding", async label => {
    await showGenusMatchWithOthersClosed( );
    const routesBefore = stack( ).map( route => route.key );
    if ( label === "Bulk importer" ) {
      rnImagePicker.launchImageLibrary.mockResolvedValueOnce( { didCancel: true } );
    }
    await openFromSheet( label );
    if ( label !== "Bulk importer" ) {
      expect( screen.queryByTestId( "AddEvidenceSheet" ) ).toBeNull( );
      const [navButtons] = await screen.findAllByTestId( /^(Camera|Media)NavButtons$/ );
      await actor.press( within( navButtons ).getByLabelText( "Close" ) );
    }
    await expectSameMatch( routesBefore );
    expect( screen.queryByTestId( "photo-count" ) ).toBeNull( );
  } );

  it( "keeps the location an imported photo brings to a sound", async ( ) => {
    renderApp( );
    await navigateToSoundRecorderFromMyObs( );
    await recordSound( );
    await matchIsShown( );
    await waitFor( ( ) => expect( world.gps.watching ).toBe( 1 ) );
    Exify.read.mockResolvedValue( { GPSLatitude: 12, GPSLongitude: 34 } );
    pickPhotos( 1 );
    await openFromSheet( "Bulk importer", "MockAddMoreMedia" );
    await matchIsShown( );
    await world.advance( 1_000 );
    await act( async ( ) => {
      world.gps.success( {
        coords: { latitude: 56, longitude: 78, accuracy: 5 },
        timestamp: Date.now( ),
      } );
    } );
    expect( world.gps.watching ).toBe( 1 );
    expect( currentObservation( ) ).toMatchObject( { latitude: 12, longitude: 34 } );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    expect( world.onlineCalls( )[0] ).toMatchObject( { lat: 12, lng: 34 } );
  } );
} );
