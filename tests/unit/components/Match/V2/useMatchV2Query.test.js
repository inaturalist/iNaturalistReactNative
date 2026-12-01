import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import { createRetryRegistry, MatchV2RetryProvider } from "components/Match/V2/retryRegistry";
import useMatchV2Query from "components/Match/V2/useMatchV2Query";
import React from "react";
import { queryClient } from "tests/helpers/render";

jest.mock( "components/LoginSignUp/AuthenticationService", ( ) => ( {
  getJWT: jest.fn( ( ) => Promise.resolve( "test-jwt" ) ),
  isLoggedIn: jest.fn( ( ) => Promise.resolve( true ) ),
} ) );

const renderQuery = ( fetch, { isOffline = false, registry = createRetryRegistry( ) } = {} ) => {
  const wrapper = ( { children } ) => (
    <QueryClientProvider client={queryClient}>
      <MatchV2Provider state={{ isOffline }} observation={{}} actions={{}}>
        <MatchV2RetryProvider registry={registry}>
          {children}
        </MatchV2RetryProvider>
      </MatchV2Provider>
    </QueryClientProvider>
  );
  const view = renderHook(
    ( ) => useMatchV2Query( ["fetchThing", 1], fetch, { retry: false } ),
    { wrapper },
  );
  return { ...view, registry };
};

describe( "useMatchV2Query", ( ) => {
  beforeEach( ( ) => {
    queryClient.clear( );
  } );

  afterEach( ( ) => {
    onlineManager.setOnline( true );
  } );

  it( "fetches with the token when the screen is online", async ( ) => {
    const fetch = jest.fn( ( ) => Promise.resolve( "thing" ) );
    const { result } = renderQuery( fetch );
    await waitFor( ( ) => expect( result.current.data ).toBe( "thing" ) );
    expect( fetch ).toHaveBeenCalledWith( { api_token: "test-jwt" } );
  } );

  it( "doesn't fetch while the screen is offline", async ( ) => {
    const fetch = jest.fn( ( ) => Promise.resolve( "thing" ) );
    const { result } = renderQuery( fetch, { isOffline: true } );
    await act( async ( ) => { await Promise.resolve( ); } );
    expect( result.current.fetchStatus ).toBe( "idle" );
    expect( fetch ).not.toHaveBeenCalled( );
  } );

  it( "doesn't refetch on its own when the connection comes back", async ( ) => {
    const fetch = jest.fn( ( ) => Promise.resolve( "thing" ) );
    const { result } = renderQuery( fetch );
    await waitFor( ( ) => expect( result.current.data ).toBe( "thing" ) );
    act( ( ) => { onlineManager.setOnline( false ); } );
    act( ( ) => { onlineManager.setOnline( true ); } );
    await act( async ( ) => { await Promise.resolve( ); } );
    expect( fetch ).toHaveBeenCalledTimes( 1 );
  } );

  it( "refetches a failed query when Match retries", async ( ) => {
    const fetch = jest.fn( )
      .mockRejectedValueOnce( new Error( "server down" ) )
      .mockResolvedValueOnce( "thing" );
    const { result, registry } = renderQuery( fetch );
    await waitFor( ( ) => expect( result.current.isError ).toBe( true ) );
    act( ( ) => { registry.retryFailed( ); } );
    await waitFor( ( ) => expect( result.current.data ).toBe( "thing" ) );
    expect( fetch ).toHaveBeenCalledTimes( 2 );
  } );

  it( "leaves a query that loaded alone when Match retries", async ( ) => {
    const fetch = jest.fn( ( ) => Promise.resolve( "thing" ) );
    const { result, registry } = renderQuery( fetch );
    await waitFor( ( ) => expect( result.current.data ).toBe( "thing" ) );
    act( ( ) => { registry.retryFailed( ); } );
    await act( async ( ) => { await Promise.resolve( ); } );
    expect( fetch ).toHaveBeenCalledTimes( 1 );
  } );

  it( "doesn't retry a failed query that's no longer on screen", async ( ) => {
    const fetch = jest.fn( ( ) => Promise.reject( new Error( "server down" ) ) );
    const { result, registry, unmount } = renderQuery( fetch );
    await waitFor( ( ) => expect( result.current.isError ).toBe( true ) );
    unmount( );
    act( ( ) => { registry.retryFailed( ); } );
    await act( async ( ) => { await Promise.resolve( ); } );
    expect( fetch ).toHaveBeenCalledTimes( 1 );
  } );
} );
