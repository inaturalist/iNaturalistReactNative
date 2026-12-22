// Match V2's retry (MOB-2043): it asks again for the AI's answer and every
// module's data, but only once the phone has a connection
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

const retry = ( ) => act( async ( ) => {
  await global.matchV2Probe.actions.retry( );
} );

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

describe( "Match V2 retry", ( ) => {
  it( "asks for nothing while the phone is offline, even once it's back online", async ( ) => {
    await showMatch( );
    await world.setNetwork( false );
    await retry( );
    expect( global.matchV2Probe.state.isOffline ).toBe( true );
    // React Query holds requests while offline and sends them on reconnect, so
    // only a reconnect shows whether retry asked for anything
    await world.setNetwork( true );
    await world.advance( 1_000 );
    expect( world.onlineCalls( ) ).toHaveLength( 1 );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 1 );
    expect( global.matchV2Probe.state.isOffline ).toBe( true );
  } );

  it( "asks for the AI's answer and the data again once a connection is back", async ( ) => {
    await showMatch( );
    await world.setNetwork( false );
    await retry( );
    await world.setNetwork( true );
    await retry( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
    await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
    await waitFor( ( ) => expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 ) );
    expect( global.matchV2Probe.state.isOffline ).toBe( false );
  } );

  it( "asks for the data once when the phone stayed online", async ( ) => {
    await showMatch( );
    await retry( );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
    await world.respondOnline( [suggestion( TAXA.cupPlant, 95 )] );
    await waitFor( ( ) => expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 ) );
    await world.advance( 1_000 );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 );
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
} );
