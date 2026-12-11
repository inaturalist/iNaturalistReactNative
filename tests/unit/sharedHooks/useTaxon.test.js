import { act, renderHook, waitFor } from "@testing-library/react-native";
import inatjs from "inaturalistjs";
import Taxon from "realmModels/Taxon";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import useTaxon from "sharedHooks/useTaxon";
import factory, { makeResponse } from "tests/factory";
import { queryClient, wrapInQueryClientContainer } from "tests/helpers/render";

jest.mock( "components/LoginSignUp/AuthenticationService", ( ) => ( {
  getJWT: jest.fn( ( ) => Promise.resolve( "test-jwt" ) ),
  isLoggedIn: jest.fn( ( ) => Promise.resolve( false ) ),
} ) );

// Lets the login check resolve so the query would have run if it was enabled
const settle = ( ) => act( ( ) => new Promise( resolve => { setTimeout( resolve, 100 ); } ) );

const wrapper = ( { children } ) => wrapInQueryClientContainer( children );

const saveTaxon = attrs => {
  safeRealmWrite( global.realm, ( ) => {
    global.realm.create( "Taxon", attrs, "modified" );
  }, "saving taxon in useTaxon test" );
};

const photo = ( ) => {
  const { id, url } = factory( "RemotePhoto" );
  return { id, url };
};

const EIGHT_DAYS_MS = 8 * 24 * 60 * 60 * 1000;

// A saved taxon with everything useTaxon needs, synced just now
const savedTaxon = ( attrs = {} ) => factory( "LocalTaxon", {
  _synced_at: new Date( ),
  _taxon_photos_synced_at: new Date( ),
  default_photo: photo( ),
  taxonPhotos: [{ photo: photo( ) }],
  ...attrs,
} );

describe( "useTaxon", ( ) => {
  beforeEach( ( ) => {
    queryClient.clear( );
    inatjs.taxa.fetch.mockReset( );
  } );

  it( "doesn't fetch a saved taxon that has its photos", async ( ) => {
    const taxon = savedTaxon( );
    saveTaxon( taxon );
    const { result } = renderHook( ( ) => useTaxon( { id: taxon.id } ), { wrapper } );
    await settle( );
    expect( inatjs.taxa.fetch ).not.toHaveBeenCalled( );
    expect( result.current.taxon.id ).toEqual( taxon.id );
    expect( result.current.isLoading ).toBe( false );
  } );

  it( "fetches a taxon with week-old photos, however recently it was saved", async ( ) => {
    const taxon = savedTaxon( {
      _taxon_photos_synced_at: new Date( Date.now( ) - EIGHT_DAYS_MS ),
    } );
    saveTaxon( taxon );
    // e.g. the iconic taxa request on app start, which has no taxon photos
    saveTaxon( Taxon.forUpdate( { id: taxon.id, ancestor_ids: taxon.ancestor_ids } ) );
    inatjs.taxa.fetch.mockResolvedValue( makeResponse( [] ) );
    renderHook( ( ) => useTaxon( { id: taxon.id } ), { wrapper } );
    await waitFor( ( ) => expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 1 ) );
  } );

  it( "fetches and saves a saved taxon whose photos were never fetched", async ( ) => {
    const taxon = savedTaxon( { _taxon_photos_synced_at: null, taxonPhotos: [] } );
    saveTaxon( taxon );
    const taxonPhotos = [{ photo: photo( ) }, { photo: photo( ) }];
    inatjs.taxa.fetch.mockResolvedValue( makeResponse( [
      factory( "RemoteTaxon", {
        id: taxon.id,
        name: taxon.name,
        preferred_common_name: taxon.preferred_common_name,
        default_photo: photo( ),
        taxon_photos: taxonPhotos,
        // inatjs adds the camelCase copy that Realm saves
        taxonPhotos,
      } ),
    ] ) );
    renderHook( ( ) => useTaxon( { id: taxon.id } ), { wrapper } );
    await waitFor( ( ) => {
      expect( global.realm.objectForPrimaryKey( "Taxon", taxon.id ).taxonPhotos.length )
        .toEqual( 2 );
    } );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 1 );
    expect(
      global.realm.objectForPrimaryKey( "Taxon", taxon.id )._taxon_photos_synced_at,
    ).toBeInstanceOf( Date );
  } );
} );

describe( "Taxon.forUpdate", ( ) => {
  const taxon = { id: 1, ancestor_ids: [1] };

  it( "marks the taxon photos as synced when the taxon has them", ( ) => {
    expect( Taxon.forUpdate( { ...taxon, taxonPhotos: [] } )._taxon_photos_synced_at )
      .toBeInstanceOf( Date );
  } );

  it( "leaves the taxon photos' sync time alone when the taxon has none", ( ) => {
    expect( Taxon.forUpdate( taxon ) ).not.toHaveProperty( "_taxon_photos_synced_at" );
  } );
} );
