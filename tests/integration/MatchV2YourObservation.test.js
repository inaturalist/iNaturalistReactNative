// What Match V2's container does for Your observation (MOB-2029): where the
// section sits
import { waitFor } from "@testing-library/react-native";
import initI18next from "i18n/initI18next";
import inatjs from "inaturalistjs";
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
