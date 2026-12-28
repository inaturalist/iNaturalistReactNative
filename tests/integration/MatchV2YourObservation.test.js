// What Match V2's container does for Your observation (MOB-2029): where the
// section sits, and the date and wild status it saves
import {
  act, screen, userEvent, waitFor,
} from "@testing-library/react-native";
import initI18next from "i18n/initI18next";
import inatjs from "inaturalistjs";
import React from "react";
import { Pressable as MockPressable } from "react-native";
import { formatISONoSeconds } from "sharedHelpers/dateAndTime";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import setupUniqueRealm from "tests/helpers/uniqueRealm";

import { renderMatch } from "./MatchRequirements/matchHarness";
import {
  makeNewObservation,
  makeWorld,
  suggestion,
  TAXA,
  taxaResponse,
} from "./MatchRequirements/matchWorld";

jest.unmock( "@react-navigation/native" );

jest.mock(
  "@react-native-community/netinfo",
  ( ) => jest.requireActual( "./MatchRequirements/mockNetInfo" ).default( ),
);

jest.mock( "sharedHooks/useSuggestions/suggestionComparisonExperiment", ( ) => ( {
  startOfflineExperimentInBackground: jest.fn( ),
} ) );

jest.mock(
  "components/Match/V2/MatchV2Screen",
  ( ) => jest.requireActual( "tests/helpers/MatchV2Probe" ),
);

const mockPickedDate = new Date( "2026-12-15T09:30:00" );
jest.mock( "components/SharedComponents/DateTimePicker", ( ) => function (
  { isDateTimePickerVisible, onDatePicked },
) {
  return isDateTimePickerVisible
    ? (
      <MockPressable
        accessibilityRole="button"
        testID="mock-date-picker-confirm"
        onPress={( ) => onDatePicked( mockPickedDate )}
      />
    )
    : null;
} );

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

beforeAll( async ( ) => {
  await initI18next( );
  jest.useFakeTimers( );
} );

beforeEach( ( ) => {
  world.reset( );
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
  inatjs.taxa.fetch.mockReset( );
  inatjs.taxa.fetch.mockResolvedValue( taxaResponse( [TAXA.cupPlant] ) );
} );

afterEach( ( ) => {
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: null } );
  useStore.setState( { observations: [], currentObservation: null } );
  global.matchV2Probe = undefined;
} );

// A new camera observation with a photo and a date, but no location yet
const observationWithoutLocation = ( ) => makeNewObservation( {
  observed_on_string: "2026-12-15T08:00",
} );

const showResult = async ( ) => {
  await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
  await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
  await waitFor( ( ) => expect( global.matchV2Probe.state.isLoading ).toBe( false ) );
};

describe( "Match V2 Your observation placement", ( ) => {
  it( "doesn't count a location still being fetched as missing", async ( ) => {
    world.setObservation( observationWithoutLocation( ) );
    renderMatch( );
    await waitFor( ( ) => expect( world.gps.watching ).toBeGreaterThan( 0 ) );
    await showResult( );
    expect( global.matchV2Probe.state.isFetchingLocation ).toBe( true );
    expect( global.matchV2Probe.state.startedWithMissingData ).toBe( false );

    await world.deliverGpsFix( { latitude: 37.7, longitude: -122.4 } );
    await waitFor( ( ) => expect( global.matchV2Probe.observation.location ).not.toBeNull( ) );
    expect( global.matchV2Probe.state.startedWithMissingData ).toBe( false );
  } );

  it( "counts the location as missing once fetching stops without one", async ( ) => {
    world.setObservation( observationWithoutLocation( ) );
    renderMatch( );
    await waitFor( ( ) => expect( world.gps.watching ).toBeGreaterThan( 0 ) );
    await showResult( );

    await world.failGps( );
    await waitFor( ( ) => expect( global.matchV2Probe.state.isFetchingLocation ).toBe( false ) );
    expect( global.matchV2Probe.state.startedWithMissingData ).toBe( true );
  } );

  it( "counts the location as missing right away without location permission", async ( ) => {
    world.denyLocationPermission( );
    world.setObservation( observationWithoutLocation( ) );
    renderMatch( );
    await showResult( );
    expect( global.matchV2Probe.state.isFetchingLocation ).toBe( false );
    expect( global.matchV2Probe.state.startedWithMissingData ).toBe( true );
  } );
} );

describe( "Match V2 Your observation actions", ( ) => {
  it( "saves the date picked in the date picker", async ( ) => {
    world.setObservation( observationWithoutLocation( ) );
    renderMatch( );
    await showResult( );
    expect( screen.queryByTestId( "mock-date-picker-confirm" ) ).toBeNull( );

    act( ( ) => global.matchV2Probe.actions.openDatePicker( ) );
    await actor.press( screen.getByTestId( "mock-date-picker-confirm" ) );

    const pickedDate = formatISONoSeconds( mockPickedDate );
    expect( useStore.getState( ).currentObservation.observed_on_string ).toBe( pickedDate );
    await waitFor( ( ) => expect( global.matchV2Probe.observation.observedOn ).toBe( pickedDate ) );
    expect( screen.queryByTestId( "mock-date-picker-confirm" ) ).toBeNull( );
  } );

  it( "keeps a location picked in the location picker when GPS reports again", async ( ) => {
    world.setObservation( observationWithoutLocation( ) );
    const { currentRoute, goBack } = renderMatch( );
    await waitFor( ( ) => expect( world.gps.watching ).toBeGreaterThan( 0 ) );
    await showResult( );
    await world.deliverGpsFix( { latitude: 37.7, longitude: -122.4 } );
    await waitFor( ( ) => expect( global.matchV2Probe.observation.location ).not.toBeNull( ) );

    act( ( ) => global.matchV2Probe.actions.openLocationPicker( ) );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "LocationPicker" ) );
    await world.pickLocation( { latitude: 10, longitude: 20 } );
    await goBack( );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "Match" ) );
    // Give a restarted watch time to start, as B-03 does
    await world.advance( 1_000 );
    expect( world.gps.watching ).toBe( 1 );

    await world.deliverGpsFix( { latitude: 38.5, longitude: -123.2 } );
    await world.advance( 1_000 );
    expect( global.matchV2Probe.observation.location ).toEqual( {
      latitude: 10,
      longitude: 20,
      placeGuess: "Picked place",
      positional_accuracy: 10,
    } );
  } );

  it( "saves wild status on the observation", async ( ) => {
    world.setObservation( observationWithoutLocation( ) );
    renderMatch( );
    await showResult( );
    expect( global.matchV2Probe.observation.captive ).toBe( false );

    act( ( ) => global.matchV2Probe.actions.setCaptive( true ) );
    expect( useStore.getState( ).currentObservation.captive_flag ).toBe( true );
    await waitFor( ( ) => expect( global.matchV2Probe.observation.captive ).toBe( true ) );

    act( ( ) => global.matchV2Probe.actions.setCaptive( false ) );
    await waitFor( ( ) => expect( global.matchV2Probe.observation.captive ).toBe( false ) );
  } );
} );
