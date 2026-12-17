import Geolocation from "@react-native-community/geolocation";
import { act, waitFor } from "@testing-library/react-native";
import initI18next from "i18n/initI18next";
import i18next from "i18next";
import inatjs from "inaturalistjs";
import { AppState } from "react-native";
import * as ReactNativePermissions from "react-native-permissions";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import factory, { makeResponse } from "tests/factory";
import { queryClient, renderApp } from "tests/helpers/render";
import setupUniqueRealm from "tests/helpers/uniqueRealm";
import { signIn, signOut } from "tests/helpers/user";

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

const respondWithCupPlantNamed = namesByLocale => {
  inatjs.observations.speciesCounts.mockImplementation( async params => {
    const name = namesByLocale[params.locale];
    return makeResponse( [{
      count: 1,
      taxon: name
        ? { ...cupPlant, preferred_common_name: name }
        : cupPlant,
    }] );
  } );
};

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

  beforeEach( async ( ) => {
    queryClient.clear( );
    inatjs.observations.speciesCounts.mockClear( );
    AppState.addEventListener.mockClear( );
    await i18next.changeLanguage( "en" );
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

  it( "asks for names in the app's language when nobody is signed in", async ( ) => {
    await i18next.changeLanguage( "de" );

    renderApp( );

    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).not.toHaveLength( 0 );
    } );
    commonNameRequests( ).forEach( ( [params] ) => {
      expect( params.locale ).toEqual( "de" );
    } );
  } );

  it( "asks for names in the app's language when someone is signed in", async ( ) => {
    await signIn( factory( "LocalUser" ), { realm: global.mockRealms[mockRealmIdentifier] } );
    await i18next.changeLanguage( "de" );

    renderApp( );

    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).not.toHaveLength( 0 );
    } );
    commonNameRequests( ).forEach( ( [params] ) => {
      expect( params.locale ).toEqual( "de" );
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
    respondWithCupPlantNamed( { en: "Cup Plant" } );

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

  it( "keeps a recently saved taxon as it is when the language has not changed", async ( ) => {
    saveTaxon( { ...cupPlant, preferred_common_name: "Cup Plant" } );
    const syncedAt = savedTaxon( cupPlant.id )._synced_at;
    inatjs.observations.speciesCounts.mockResolvedValue( makeResponse( [
      { count: 2, taxon: { ...cupPlant, preferred_common_name: "Cup Plant" } },
      { count: 1, taxon: compassPlant },
    ] ) );

    renderApp( );

    await waitFor( ( ) => {
      expect( savedTaxon( compassPlant.id ) ).not.toBeNull( );
    } );
    expect( savedTaxon( cupPlant.id )._synced_at ).toEqual( syncedAt );
  } );

  it( "keeps a recently saved taxon when the language is set after the first render", async ( ) => {
    saveTaxon( { ...cupPlant, preferred_common_name: "Cup Plant" } );
    const syncedAt = savedTaxon( cupPlant.id )._synced_at;
    i18next.language = undefined;
    renderApp( );
    await settle( );

    await act( async ( ) => {
      await i18next.changeLanguage( "en" );
    } );
    await settle( );

    expect( savedTaxon( cupPlant.id )._synced_at ).toEqual( syncedAt );
  } );

  it( "replaces a recently saved name when the app's language changes", async ( ) => {
    saveTaxon( { ...cupPlant, preferred_common_name: "Cup Plant" } );
    respondWithCupPlantNamed( { en: "Cup Plant", de: "Durchwachsene Silphie" } );
    renderApp( );
    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).not.toHaveLength( 0 );
    } );

    await act( async ( ) => {
      await i18next.changeLanguage( "de" );
    } );

    await waitFor( ( ) => {
      expect( savedTaxon( cupPlant.id ).preferred_common_name )
        .toEqual( "Durchwachsene Silphie" );
    } );
  } );

  it( "removes a saved name when the new language has no name for the taxon", async ( ) => {
    saveTaxon( { ...cupPlant, preferred_common_name: "Cup Plant" } );
    respondWithCupPlantNamed( { en: "Cup Plant" } );
    renderApp( );
    await waitFor( ( ) => {
      expect( commonNameRequests( ) ).not.toHaveLength( 0 );
    } );

    await act( async ( ) => {
      await i18next.changeLanguage( "ja" );
    } );

    await waitFor( ( ) => {
      expect( savedTaxon( cupPlant.id ).preferred_common_name ).toBeNull( );
    } );
  } );
} );
