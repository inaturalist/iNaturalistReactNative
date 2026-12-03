import { fetchRemoteUser } from "api/users";
import inatjs from "inaturalistjs";
import { makeResponse } from "tests/factory";

jest.mock( "inaturalistjs" );

const mockFetch = jest.mocked( inatjs.users.fetch );

describe( "users", ( ) => {
  beforeEach( ( ) => {
    jest.resetAllMocks( );
    mockFetch.mockResolvedValue( makeResponse( [{ id: 1 }] ) );
  } );

  describe( "fetchRemoteUser", ( ) => {
    it( "passes the token and signal as opts, not as request params", async ( ) => {
      const opts = { api_token: "test-token", signal: new AbortController( ).signal };

      await fetchRemoteUser( 1, { per_page: 1 }, opts );

      expect( mockFetch ).toHaveBeenCalledWith(
        1,
        expect.not.objectContaining( { api_token: "test-token" } ),
        opts,
      );
      expect( mockFetch.mock.calls[0][1] ).toMatchObject( { per_page: 1 } );
    } );
  } );
} );
