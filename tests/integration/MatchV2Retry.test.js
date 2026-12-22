// Match V2's retry (MOB-2043): once the phone has a connection, it asks again
// for every module's data, and for the AI's answer unless the server already
// gave one
import NetInfo from "@react-native-community/netinfo";
import { act, waitFor } from "@testing-library/react-native";
import * as apiError from "api/error";
import offlineBanner from "components/Match/V2/modules/OfflineBanner";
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
  prediction,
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
const actualHandleError = jest.requireActual( "api/error" ).default;
const probe = ( ) => global.matchV2Probe;
const bannerShows = ( ) => offlineBanner.isVisible( probe( ).state, probe( ).data );

// Taps retry without waiting for it to finish: one that asks the AI again
// waits for its answer. Returns { running } for finish( ): an async function
// returning the promise itself would wait for it
const startRetry = async ( ) => {
  let running;
  await act( async ( ) => { running = probe( ).actions.retry( ); } );
  return { running };
};

// React Query reports results on timers, which are fake here, so step the
// clock until the retry is done
const finish = async ( { running } ) => {
  let done = false;
  running.then( ( ) => { done = true; } );
  for ( let waited = 0; !done && waited < 5_000; waited += 250 ) {
    // eslint-disable-next-line no-await-in-loop
    await world.advance( 250 );
  }
  expect( done ).toBe( true );
};

const retry = async ( ) => finish( await startRetry( ) );

// No response: the request never reached the server
const unreachable = ( ) => new TypeError( "Network request failed" );

beforeAll( async ( ) => {
  await initI18next( );
  jest.useFakeTimers( );
} );

beforeEach( ( ) => {
  world.reset( );
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
  jest.spyOn( apiError, "default" ).mockImplementation( ( e, options ) => {
    const result = actualHandleError( e, options );
    if ( options?.throw === false ) {
      return result.catch( ( ) => undefined );
    }
    return result;
  } );
  inatjs.taxa.fetch.mockReset( );
  inatjs.taxa.fetch.mockResolvedValue( taxaResponse( [TAXA.cupPlant] ) );
} );

afterEach( ( ) => {
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: null } );
  useStore.setState( { observations: [], currentObservation: null } );
  global.matchV2Probe = undefined;
} );

// Match with the AI's answer and the taxon's details loaded
const showMatch = async ( ) => {
  world.setObservation( makeNewObservation( ) );
  renderMatch( );
  await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
  await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
  await waitFor( ( ) => expect( global.matchV2Probe.data.taxon.status ).toBe( "success" ) );
  expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 1 );
};

// Match offline from the start, with the on-device model's answer
const showOnDeviceMatch = async ( predictions, observation = makeNewObservation( ) ) => {
  await world.setNetwork( false );
  world.setObservation( observation );
  renderMatch( );
  await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
  await world.respondOffline( predictions );
  await waitFor( ( ) => expect( probe( ).state.isLoading ).toBe( false ) );
  expect( probe( ).state.isOffline ).toBe( true );
};

describe( "Match V2 retry", ( ) => {
  it( "asks for nothing while the phone is offline, even once it's back online", async ( ) => {
    await showMatch( );
    await world.setNetwork( false );
    await retry( );
    expect( probe( ).state.isOffline ).toBe( true );
    expect( probe( ).state.isRetrying ).toBe( false );
    // React Query holds requests while offline and sends them on reconnect, so
    // only a reconnect shows whether retry asked for anything
    await world.setNetwork( true );
    await world.advance( 1_000 );
    expect( world.onlineCalls( ) ).toHaveLength( 1 );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 1 );
    expect( probe( ).state.isOffline ).toBe( true );
  } );

  it( "asks the AI again once a connection is back when its answer "
    + "came from the device", async ( ) => {
    await showOnDeviceMatch( [prediction( TAXA.cupPlant, 95 )] );
    expect( bannerShows( ) ).toBe( true );
    await world.setNetwork( true );
    const running = await startRetry( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    expect( probe( ).state.isRetrying ).toBe( true );
    await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
    await finish( running );
    expect( inatjs.taxa.fetch ).toHaveBeenCalled( );
    expect( probe( ).state.isOffline ).toBe( false );
    expect( probe( ).state.isRetrying ).toBe( false );
    expect( bannerShows( ) ).toBe( false );
  } );

  it( "asks for the data again, but not an answer the server already gave, once a connection "
    + "is back", async ( ) => {
    await showMatch( );
    await world.setNetwork( false );
    await retry( );
    await world.setNetwork( true );
    await retry( );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 );
    expect( world.onlineCalls( ) ).toHaveLength( 1 );
    expect( probe( ).state.isOffline ).toBe( false );
  } );

  it( "asks for the data once, and not the AI's answer, when the phone "
    + "stayed online", async ( ) => {
    await showMatch( );
    await retry( );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 );
    await world.advance( 1_000 );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 );
    expect( world.onlineCalls( ) ).toHaveLength( 1 );
  } );

  it( "shows the banner when the data can't reach the server, and a retry "
    + "reloads it", async ( ) => {
    inatjs.taxa.fetch.mockRejectedValue( unreachable( ) );
    world.setObservation( makeNewObservation( ) );
    renderMatch( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
    // Failed requests that never reached the server are retried a few times
    await world.advance( 30_000, 500 );
    expect( probe( ).data.unreachable ).toBe( true );
    expect( bannerShows( ) ).toBe( true );
    inatjs.taxa.fetch.mockResolvedValue( taxaResponse( [TAXA.cupPlant] ) );
    await retry( );
    expect( probe( ).data.taxon.status ).toBe( "success" );
    expect( bannerShows( ) ).toBe( false );
    expect( world.onlineCalls( ) ).toHaveLength( 1 );
  } );

  it( "doesn't show the banner when the server answers with an error", async ( ) => {
    // A 503 isn't retried, so the query fails at once
    inatjs.taxa.fetch.mockRejectedValue(
      Object.assign( new Error( "server down" ), { status: 503 } ),
    );
    world.setObservation( makeNewObservation( ) );
    renderMatch( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
    await waitFor( ( ) => expect( probe( ).data.taxon.status ).toBe( "error" ) );
    expect( probe( ).data.unreachable ).toBe( false );
    expect( bannerShows( ) ).toBe( false );
  } );

  it( "doesn't show the banner when the AI's server answers with errors too slowly to try "
    + "them all", async ( ) => {
    // Two 1.5s errors and the waits between tries outlast the first 5s
    world.onlineAlwaysFails( 500, { delayMs: 1_500 } );
    world.setObservation( makeNewObservation( ) );
    renderMatch( );
    await world.advance( 5_000 );
    expect( world.onlineCalls( ) ).toHaveLength( 2 );
    await waitFor( ( ) => expect( world.offlineCalls( ) ).toHaveLength( 1 ) );
    await world.respondOffline( [prediction( TAXA.cupPlant, 95 )] );
    await waitFor( ( ) => expect( probe( ).state.isLoading ).toBe( false ) );
    expect( probe( ).state.serverUnreachable ).toBe( false );
    expect( bannerShows( ) ).toBe( false );
  } );

  it( "starts one retry when the person taps twice", async ( ) => {
    await showMatch( );
    NetInfo.refresh.mockClear( );
    let first;
    let second;
    await act( async ( ) => {
      first = probe( ).actions.retry( );
      second = probe( ).actions.retry( );
    } );
    await finish( { running: Promise.all( [first, second] ) } );
    // Each retry starts by asking for the connection
    expect( NetInfo.refresh ).toHaveBeenCalledTimes( 1 );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 );
  } );
} );
