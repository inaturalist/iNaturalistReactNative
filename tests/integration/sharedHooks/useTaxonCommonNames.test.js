import Geolocation from "@react-native-community/geolocation";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import useTaxonCommonNames from "components/hooks/useTaxonCommonNames";
import initI18next from "i18n/initI18next";
import inatjs from "inaturalistjs";
import { AppState } from "react-native";
import * as ReactNativePermissions from "react-native-permissions";
import { useOnboardingShown } from "sharedHelpers/installData";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import { zustandStorage } from "stores/useStore";
import factory, { makeResponse } from "tests/factory";
import { queryClient, renderApp, wrapInQueryClientContainer } from "tests/helpers/render";
import setupUniqueRealm from "tests/helpers/uniqueRealm";
import { signOut } from "tests/helpers/user";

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

const cupPlant = factory( "RemoteTaxon", {
  id: 745,
  name: "Silphium perfoliatum",
  iconic_taxon_name: "Plantae",
  rank: "species",
  rank_level: 10,
} );
const compassPlant = factory( "RemoteTaxon", {
  id: 746,
  name: "Silphium laciniatum",
  preferred_common_name: "Compass Plant",
  iconic_taxon_name: "Plantae",
  rank: "species",
  rank_level: 10,
} );

const commonNameRequests = ( ) => inatjs.observations.speciesCounts.mock.calls
  .filter( ( [params] ) => params.per_page === 500 );

const chicago = { latitude: 41.88, longitude: -87.63 };

const locationPermissionIs = status => jest.spyOn( ReactNativePermissions, "checkMultiple" )
  .mockResolvedValue( { "ios.permission.LOCATION_WHEN_IN_USE": status } );

const returnToApp = ( ) => act( async ( ) => {
  AppState.addEventListener.mock.calls
    .filter( ( [type] ) => type === "change" )
    .forEach( ( [, listener] ) => listener( "active" ) );
} );

// Gives any extra request time to go out before we count them
const settle = ( ) => act( async ( ) => {
  await new Promise( resolve => { setTimeout( resolve, 100 ); } );
} );

const saveTaxon = taxon => {
  const realm = global.mockRealms[mockRealmIdentifier];
  safeRealmWrite( realm, ( ) => {
    realm.create( "Taxon", { ...taxon, _synced_at: new Date( ) }, "modified" );
  }, "write taxon, useTaxonCommonNames test" );
};

const savedTaxon = id => global.mockRealms[mockRealmIdentifier].objectForPrimaryKey( "Taxon", id );

describe( "useTaxonCommonNames", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( );
  } );

  beforeEach( ( ) => {
    queryClient.clear( );
    zustandStorage.removeItem( "lastCommonNamesPreload" );
    inatjs.observations.speciesCounts.mockClear( );
    AppState.addEventListener.mockClear( );
    locationPermissionIs( "granted" );
    Geolocation.getCurrentPosition.mockImplementation( onSuccess => onSuccess( {
      coords: { ...chicago, accuracy: 2000 },
    } ) );
  } );

  afterEach( async ( ) => {
    inatjs.observations.speciesCounts.mockReset( );
    inatjs.observations.speciesCounts.mockResolvedValue( makeResponse( ) );
    Geolocation.getCurrentPosition.mockReset( );
    jest.restoreAllMocks( );
    await signOut( { realm: global.mockRealms[mockRealmIdentifier] } );
  } );

  it( "asks for the taxa observed around the user", async ( ) => {
    renderApp( );

    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).not.toHaveLength( 0 );
    } );
    commonNameRequests( ).forEach( ( [params] ) => {
      expect( params ).toMatchObject( { lat: chicago.latitude, lng: chicago.longitude } );
    } );
  } );

  it( "waits for onboarding to finish, then asks for taxa around the user", async ( ) => {
    useOnboardingShown.mockImplementation( ( ) => [false, jest.fn( )] );
    try {
      locationPermissionIs( "denied" );
      const { rerender } = renderHook( ( ) => useTaxonCommonNames( ), {
        wrapper: ( { children } ) => wrapInQueryClientContainer( children ),
      } );
      await settle( );
      locationPermissionIs( "granted" );
      await returnToApp( );
      await settle( );
      expect( commonNameRequests( ) ).toHaveLength( 0 );

      useOnboardingShown.mockImplementation( ( ) => [true, jest.fn( )] );
      rerender( );
      await settle( );
      expect( commonNameRequests( ) ).toHaveLength( 1 );
      expect( commonNameRequests( )[0][0] ).toMatchObject( {
        lat: chicago.latitude,
        lng: chicago.longitude,
        page: 1,
      } );
    } finally {
      useOnboardingShown.mockImplementation( ( ) => [true, jest.fn( )] );
    }
  } );

  it( "asks only once, after the location is known", async ( ) => {
    let provideLocation;
    Geolocation.getCurrentPosition.mockImplementation( onSuccess => {
      provideLocation = ( ) => onSuccess( { coords: { ...chicago, accuracy: 2000 } } );
    } );
    renderApp( );
    await waitFor( ( ) => {
      expect( provideLocation ).toBeDefined( );
    } );
    await settle( );
    expect( commonNameRequests( ) ).toHaveLength( 0 );

    await act( async ( ) => provideLocation( ) );
    await settle( );

    expect( commonNameRequests( ) ).toHaveLength( 1 );
    expect( commonNameRequests( )[0][0] ).toMatchObject( {
      lat: chicago.latitude,
      lng: chicago.longitude,
    } );
  } );

  it( "asks only once when two location lookups overlap", async ( ) => {
    const pendingLookups = [];
    Geolocation.getCurrentPosition.mockImplementation( onSuccess => {
      pendingLookups.push( onSuccess );
    } );
    renderApp( );
    await waitFor( ( ) => {
      expect( pendingLookups ).toHaveLength( 1 );
    } );
    await returnToApp( );
    await waitFor( ( ) => {
      expect( pendingLookups ).toHaveLength( 2 );
    } );

    await act( async ( ) => pendingLookups[0]( { coords: { ...chicago, accuracy: 2000 } } ) );
    await settle( );
    await act( async ( ) => pendingLookups[1]( {
      coords: { latitude: 41.89, longitude: -87.64, accuracy: 2000 },
    } ) );
    await settle( );

    expect( commonNameRequests( ) ).toHaveLength( 1 );
  } );

  it( "asks once for the most observed taxa worldwide without location permission", async ( ) => {
    locationPermissionIs( "denied" );
    renderApp( );

    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).toHaveLength( 1 );
    } );
    const [params] = commonNameRequests( )[0];
    expect( params ).not.toHaveProperty( "lat" );
    expect( params ).not.toHaveProperty( "lng" );

    await returnToApp( );
    await settle( );
    expect( commonNameRequests( ) ).toHaveLength( 1 );
  } );

  it( "asks for nearby taxa on return to the app after permission is granted", async ( ) => {
    locationPermissionIs( "denied" );
    renderApp( );
    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).toHaveLength( 1 );
    } );

    locationPermissionIs( "granted" );
    await returnToApp( );

    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).toHaveLength( 2 );
    } );
    expect( commonNameRequests( )[1][0] ).toMatchObject( {
      lat: chicago.latitude,
      lng: chicago.longitude,
    } );
  } );

  it( "asks for taxa worldwide, then nearby, when the first location lookup fails", async ( ) => {
    Geolocation.getCurrentPosition.mockImplementation( ( _onSuccess, onError ) => onError( {
      code: 3,
      message: "Location request timed out",
    } ) );
    renderApp( );
    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).toHaveLength( 1 );
    } );
    expect( commonNameRequests( )[0][0] ).not.toHaveProperty( "lat" );

    Geolocation.getCurrentPosition.mockImplementation( onSuccess => onSuccess( {
      coords: { ...chicago, accuracy: 2000 },
    } ) );
    await returnToApp( );

    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).toHaveLength( 2 );
    } );
    expect( commonNameRequests( )[1][0] ).toMatchObject( {
      lat: chicago.latitude,
      lng: chicago.longitude,
    } );
  } );

  it( "asks for each taxon's rank and ancestors", async ( ) => {
    renderApp( );

    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).not.toHaveLength( 0 );
    } );
    const [params] = commonNameRequests( )[0];
    expect( params.fields.taxon ).toMatchObject( {
      ancestor_ids: true,
      rank: true,
      rank_level: true,
    } );
  } );

  it( "adds the rank to a taxon that was saved without one", async ( ) => {
    saveTaxon( {
      id: cupPlant.id,
      name: cupPlant.name,
      preferred_common_name: "Cup Plant",
      iconic_taxon_name: cupPlant.iconic_taxon_name,
    } );
    inatjs.observations.speciesCounts.mockResolvedValue( makeResponse( [
      { count: 1, taxon: { ...cupPlant, preferred_common_name: "Cup Plant" } },
    ] ) );

    renderApp( );

    await waitFor( ( ) => {
      expect( savedTaxon( cupPlant.id ).rank_level ).toEqual( 10 );
    } );
    expect( savedTaxon( cupPlant.id ).rank ).toEqual( "species" );
  } );

  it( "saves the other taxa when one has no ancestors", async ( ) => {
    const withoutAncestors = { ...compassPlant, id: 747, ancestor_ids: [] };
    const savedAfter = { ...compassPlant, id: 748 };
    inatjs.observations.speciesCounts.mockResolvedValue( makeResponse( [
      { count: 2, taxon: withoutAncestors },
      { count: 1, taxon: savedAfter },
    ] ) );

    renderApp( );

    await waitFor( ( ) => {
      expect( savedTaxon( savedAfter.id )?.preferred_common_name ).toEqual( "Compass Plant" );
    } );
    expect( savedTaxon( withoutAncestors.id ) ).toBeNull( );
  } );

  describe( "fetching several pages", ( ) => {
    const pageOfTaxa = ( page, size = 500 ) => makeResponse(
      Array.from( { length: size }, ( _, i ) => ( {
        count: 1,
        taxon: { ...compassPlant, id: page * 1000 + i },
      } ) ),
    );
    const requestedPages = ( ) => commonNameRequests( ).map( ( [params] ) => params.page );
    const moveTo = coords => Geolocation.getCurrentPosition.mockImplementation(
      onSuccess => onSuccess( { coords: { ...coords, accuracy: 2000 } } ),
    );
    let unmount;
    const launch = async ( ) => {
      ( { unmount } = renderHook( ( ) => useTaxonCommonNames( ), {
        wrapper: ( { children } ) => wrapInQueryClientContainer( children ),
      } ) );
      // Each page is only saved, and the next requested, once an act finishes
      await settle( );
      await settle( );
      await settle( );
    };
    // Like quitting and reopening the app
    const relaunch = async ( ) => {
      unmount( );
      queryClient.clear( );
      inatjs.observations.speciesCounts.mockClear( );
      await launch( );
    };

    it( "stops at 5000 taxa", async ( ) => {
      inatjs.observations.speciesCounts.mockImplementation(
        async ( { page } ) => pageOfTaxa( page ),
      );
      await launch( );
      await waitFor( ( ) => expect( savedTaxon( 10499 ) ).not.toBeNull( ), { timeout: 10000 } );
      await settle( );
      expect( requestedPages( ) ).toEqual( [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] );
      expect( commonNameRequests( )[9][0].radius ).toEqual( 100 );
    }, 20000 );

    it( "keeps the pages it got when a later one fails, but is not finished", async ( ) => {
      inatjs.observations.speciesCounts.mockImplementation( async ( { page } ) => {
        if ( page === 2 ) throw new TypeError( "Network request failed" );
        return pageOfTaxa( page );
      } );
      await launch( );
      expect( requestedPages( ) ).toContain( 2 );
      expect( savedTaxon( 1499 ) ).not.toBeNull( );
      expect( zustandStorage.getItem( "lastCommonNamesPreload" ) ).toBeNull( );
    } );

    it( "asks again after a finished preload only when far away or a week later", async ( ) => {
      inatjs.observations.speciesCounts.mockImplementation(
        async ( { page } ) => ( page === 1
          ? pageOfTaxa( page )
          : pageOfTaxa( page, 3 ) ),
      );
      await launch( );
      expect( savedTaxon( 2002 ) ).not.toBeNull( );
      expect( requestedPages( ) ).toEqual( [1, 2] );

      await relaunch( );
      expect( requestedPages( ) ).toEqual( [] );

      moveTo( { latitude: 42.1, longitude: -87.8 } );
      await relaunch( );
      expect( requestedPages( ) ).toEqual( [] );

      moveTo( { latitude: 39.3, longitude: -117 } );
      await relaunch( );
      expect( requestedPages( ) ).toEqual( [1, 2] );

      const now = Date.now( );
      jest.spyOn( Date, "now" ).mockImplementation( ( ) => now + 8 * 24 * 60 * 60 * 1000 );
      await relaunch( );
      expect( requestedPages( ) ).toEqual( [1, 2] );
    } );
  } );
} );
