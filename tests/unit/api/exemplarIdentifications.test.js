import fetchExemplarIdentifications from "api/exemplarIdentifications";
import inatjs from "inaturalistjs";
import { makeResponse } from "tests/factory";

jest.mock( "inaturalistjs" );

const EXEMPLAR_IDENTIFICATION = {
  id: 1,
  identification: { body: "Check the hindwing.", user: { login: "a" } },
};
const OPTS = { api_token: "test-jwt" };

describe( "fetchExemplarIdentifications", ( ) => {
  beforeEach( ( ) => {
    jest.mocked( inatjs.exemplar_identifications.search ).mockReset( );
  } );

  it( "asks once for the taxon's ten most relevant, with no relevance floor", async ( ) => {
    inatjs.exemplar_identifications.search.mockResolvedValue(
      makeResponse( [EXEMPLAR_IDENTIFICATION] ),
    );
    await expect( fetchExemplarIdentifications( 48662, OPTS ) )
      .resolves.toEqual( [EXEMPLAR_IDENTIFICATION] );
    expect( inatjs.exemplar_identifications.search ).toHaveBeenCalledTimes( 1 );
    const [params, opts] = inatjs.exemplar_identifications.search.mock.calls[0];
    expect( params ).toEqual( expect.objectContaining( {
      taxon_id: 48662,
      order_by: "relevance",
      order: "desc",
      per_page: 10,
    } ) );
    expect( params ).not.toHaveProperty( "min_relevance" );
    expect( opts ).toBe( OPTS );
  } );

  it( "is empty when the taxon has none", async ( ) => {
    inatjs.exemplar_identifications.search.mockResolvedValue( makeResponse( [] ) );
    await expect( fetchExemplarIdentifications( 48662, OPTS ) ).resolves.toEqual( [] );
  } );

  it( "throws when the request fails", async ( ) => {
    inatjs.exemplar_identifications.search.mockRejectedValue(
      Object.assign( new Error( "server down" ), { status: 503 } ),
    );
    await expect( fetchExemplarIdentifications( 48662, OPTS ) ).rejects.toThrow( );
  } );
} );
