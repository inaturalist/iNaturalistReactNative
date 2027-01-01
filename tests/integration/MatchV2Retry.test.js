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
  ICONIC_TAXA,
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
const realm = ( ) => global.mockRealms[mockRealmIdentifier];
const savedObservation = uuid => realm( ).objectForPrimaryKey( "Observation", uuid );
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
  realm( ).write( ( ) => {
    ICONIC_TAXA.forEach( taxon => {
      realm( ).create( "Taxon", { ...taxon, isIconic: true }, "modified" );
    } );
  } );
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

  it( "keeps the banner while a retry of the data runs, whether or not it works", async ( ) => {
    inatjs.taxa.fetch.mockRejectedValue( unreachable( ) );
    world.setObservation( makeNewObservation( ) );
    renderMatch( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
    await world.advance( 30_000, 500 );
    expect( bannerShows( ) ).toBe( true );

    let settle;
    const holdNextFetch = ( ) => inatjs.taxa.fetch.mockImplementationOnce(
      ( ) => new Promise( ( resolve, reject ) => { settle = { resolve, reject }; } ),
    );

    holdNextFetch( );
    const failing = await startRetry( );
    await world.advance( 1_000 );
    expect( probe( ).state.isRetrying ).toBe( true );
    expect( bannerShows( ) ).toBe( true );
    await act( async ( ) => { settle.reject( unreachable( ) ); } );
    await world.advance( 30_000, 500 );
    await finish( failing );
    expect( probe( ).state.isRetrying ).toBe( false );
    expect( bannerShows( ) ).toBe( true );

    holdNextFetch( );
    const working = await startRetry( );
    await world.advance( 1_000 );
    expect( bannerShows( ) ).toBe( true );
    await act( async ( ) => { settle.resolve( taxaResponse( [TAXA.cupPlant] ) ); } );
    await finish( working );
    expect( bannerShows( ) ).toBe( false );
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

  it( "keeps a chosen match the new results leave out, with the score it had", async ( ) => {
    await showOnDeviceMatch( [
      prediction( TAXA.cupPlant, 95 ),
      prediction( TAXA.compassPlant, 40 ),
    ] );
    await act( async ( ) => { probe( ).actions.chooseAlternative( TAXA.compassPlant.id ); } );
    const chosen = probe( ).state.match;
    expect( chosen.taxon.id ).toBe( TAXA.compassPlant.id );
    await world.setNetwork( true );
    const running = await startRetry( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    await world.respondOnline( [
      suggestion( TAXA.rosinweed, 96 ),
      suggestion( TAXA.cupPlant, 40 ),
    ] );
    await finish( running );
    expect( probe( ).state.match.taxon.id ).toBe( TAXA.compassPlant.id );
    expect( probe( ).state.match.combined_score ).toBe( chosen.combined_score );
  } );

  it( "keeps a chosen match with its new score when the new results have it", async ( ) => {
    await showOnDeviceMatch( [
      prediction( TAXA.cupPlant, 95 ),
      prediction( TAXA.compassPlant, 40 ),
    ] );
    await act( async ( ) => { probe( ).actions.chooseAlternative( TAXA.compassPlant.id ); } );
    await world.setNetwork( true );
    const running = await startRetry( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
    await world.respondOnline( [
      suggestion( TAXA.cupPlant, 90 ),
      suggestion( TAXA.compassPlant, 70 ),
    ] );
    await finish( running );
    expect( probe( ).state.match ).toMatchObject( {
      taxon: { id: TAXA.compassPlant.id },
      combined_score: 70,
    } );
  } );

  describe( "a group picked in no ID", ( ) => {
    const pickGroup = ( ) => act( async ( ) => {
      probe( ).actions.selectIconicTaxon(
        realm( ).objectForPrimaryKey( "Taxon", ICONIC_TAXA[1].id ),
      );
    } );

    it( "stays, and is saved as the person's ID, when a retry finds a match", async ( ) => {
      const observation = makeNewObservation( );
      await showOnDeviceMatch( [], observation );
      expect( probe( ).state.kind ).toBe( "noId" );
      expect( bannerShows( ) ).toBe( true );
      await pickGroup( );
      await world.setNetwork( true );
      const running = await startRetry( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
      await finish( running );
      expect( probe( ).state.kind ).toBe( "noId" );
      expect( probe( ).state.selectedIconicTaxon.id ).toBe( ICONIC_TAXA[1].id );
      await act( async ( ) => { await probe( ).actions.save( ); } );
      expect( savedObservation( observation.uuid ) ).toMatchObject( {
        taxon: { id: ICONIC_TAXA[1].id },
        owners_identification_from_vision: false,
      } );
    } );

    it( "stays when GPS brings a match", async ( ) => {
      world.setObservation( makeNewObservation( ) );
      renderMatch( );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
      await world.respondOnline( [] );
      await waitFor( ( ) => expect( probe( ).state.kind ).toBe( "noId" ) );
      await pickGroup( );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
      await waitFor( ( ) => expect( probe( ).state.isLoading ).toBe( false ) );
      expect( probe( ).state.kind ).toBe( "noId" );
      expect( probe( ).state.selectedIconicTaxon.id ).toBe( ICONIC_TAXA[1].id );
    } );
  } );
} );
