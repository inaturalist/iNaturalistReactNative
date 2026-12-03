import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { Text } from "react-native";
import type { NonAuthenticatedQueryFunction } from "sharedHooks/useQuery";
import useNonAuthenticatedQuery from "sharedHooks/useQuery";

const QUERY_KEY = ["useNonAuthenticatedQueryTest"];

interface ProbeProps {
  queryFn: NonAuthenticatedQueryFunction<string>;
}

const Probe = ( { queryFn }: ProbeProps ) => {
  const { data } = useNonAuthenticatedQuery( QUERY_KEY, queryFn );
  return <Text>{data ?? "no data"}</Text>;
};

const renderProbe = (
  queryClient: QueryClient,
  queryFn: NonAuthenticatedQueryFunction<string>,
) => render(
  <QueryClientProvider client={queryClient}>
    <Probe queryFn={queryFn} />
  </QueryClientProvider>,
);

describe( "useNonAuthenticatedQuery", ( ) => {
  let queryClient: QueryClient;

  beforeEach( ( ) => {
    queryClient = new QueryClient( { defaultOptions: { queries: { gcTime: Infinity } } } );
  } );

  afterEach( ( ) => {
    queryClient.clear( );
  } );

  it( "calls the fetch with only the abort signal and caches under the given key", async ( ) => {
    const queryFn = jest.fn( ( ) => Promise.resolve( "hello" ) );
    renderProbe( queryClient, queryFn );

    expect( await screen.findByText( "hello" ) ).toBeVisible( );
    expect( queryFn ).toHaveBeenCalledWith( { signal: expect.any( AbortSignal ) } );
    expect( queryClient.getQueryData( QUERY_KEY ) ).toEqual( "hello" );
  } );

  it( "aborts the request when the screen unmounts mid-fetch", async ( ) => {
    let signal: AbortSignal | undefined;
    const queryFn = jest.fn( ( opts: { signal: AbortSignal } ) => {
      ( { signal } = opts );
      return new Promise<string>( ( ) => { } );
    } );
    const { unmount } = renderProbe( queryClient, queryFn );
    await waitFor( ( ) => expect( queryFn ).toHaveBeenCalled( ) );
    expect( signal?.aborted ).toBe( false );

    unmount( );

    expect( signal?.aborted ).toBe( true );
  } );
} );
