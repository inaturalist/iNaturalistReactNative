import isNetworkError from "sharedHelpers/isNetworkError";

describe( "isNetworkError", ( ) => {
  it( "is true when the request never reached the server", ( ) => {
    expect( isNetworkError( new TypeError( "Network request failed" ) ) ).toBe( true );
  } );

  it( "is false for an error the server answered with", ( ) => {
    const serverError = Object.assign( new Error( "Internal Server Error" ), { status: 500 } );
    expect( isNetworkError( serverError ) ).toBe( false );
  } );

  it( "is false for other TypeErrors", ( ) => {
    expect( isNetworkError( new TypeError( "undefined is not a function" ) ) ).toBe( false );
  } );

  it( "is false without an error", ( ) => {
    expect( isNetworkError( undefined ) ).toBe( false );
    expect( isNetworkError( null ) ).toBe( false );
  } );
} );
