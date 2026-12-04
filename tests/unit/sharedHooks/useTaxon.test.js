import { act, renderHook, waitFor } from "@testing-library/react-native";
import inatjs from "inaturalistjs";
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

// A saved taxon with everything useTaxon needs, synced just now
const savedTaxon = ( attrs = {} ) => factory( "LocalTaxon", {
  _synced_at: new Date( ),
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

  it( "fetches and saves a saved taxon with no taxon photos", async ( ) => {
    const taxon = savedTaxon( { taxonPhotos: [] } );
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
  } );
} );
