// Before the sensitive-info mock, which requires this module as it loads
import "components/LoginSignUp/AuthenticationService";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  render, screen, userEvent, waitFor,
} from "@testing-library/react-native";
import React from "react";
import { Pressable, Text } from "react-native";
import { setItem } from "react-native-sensitive-info";
import type { InfiniteQueryFunction } from "sharedHooks/useAuthenticatedInfiniteQuery";
import useAuthenticatedInfiniteQuery from "sharedHooks/useAuthenticatedInfiniteQuery";
import { authenticatedQueryKey } from "sharedHooks/useAuthenticatedQuery";

const QUERY_KEY = ["useAuthenticatedInfiniteQueryTest"];

const signIn = async ( ) => {
  await setItem( "accessToken", "access-token", { service: "app" } );
  await setItem( "jwtToken", "test-jwt", { service: "app" } );
  await setItem( "jwtGeneratedAt", Date.now( ).toString( ), { service: "app" } );
};

interface Page {
  page: number;
}

interface ProbeProps {
  queryFn: InfiniteQueryFunction<Page, number>;
}

const Probe = ( { queryFn }: ProbeProps ) => {
  const { data, fetchNextPage } = useAuthenticatedInfiniteQuery( QUERY_KEY, queryFn, {
    getNextPageParam: lastPage => lastPage.page + 1,
  } );
  const pages = data?.pages.map( ( { page } ) => page ).join( "," );
  return (
    <Pressable accessibilityRole="button" onPress={( ) => fetchNextPage( )}>
      <Text>{`pages: ${pages ?? "none"}`}</Text>
    </Pressable>
  );
};

const renderProbe = (
  queryClient: QueryClient,
  queryFn: InfiniteQueryFunction<Page, number>,
) => render(
  <QueryClientProvider client={queryClient}>
    <Probe queryFn={queryFn} />
  </QueryClientProvider>,
);

describe( "useAuthenticatedInfiniteQuery", ( ) => {
  let queryClient: QueryClient;

  beforeEach( async ( ) => {
    queryClient = new QueryClient( { defaultOptions: { queries: { gcTime: Infinity } } } );
    await signIn( );
  } );

  afterEach( ( ) => {
    queryClient.clear( );
  } );

  it( "calls the fetch with only the page param, plus the token and abort signal", async ( ) => {
    const queryFn = jest.fn(
      ( { pageParam = 1 }: { pageParam: number | undefined } ) => Promise.resolve(
        { page: pageParam },
      ),
    );
    renderProbe( queryClient, queryFn );

    expect( await screen.findByText( "pages: 1" ) ).toBeVisible( );
    const opts = { api_token: "test-jwt", signal: expect.any( AbortSignal ) };
    expect( queryFn ).toHaveBeenCalledWith( { pageParam: undefined }, opts );

    await userEvent.press( screen.getByRole( "button" ) );

    expect( await screen.findByText( "pages: 1,2" ) ).toBeVisible( );
    expect( queryFn ).toHaveBeenLastCalledWith( { pageParam: 2 }, opts );
  } );

  it( "keys the cache by login state, like useAuthenticatedQuery", async ( ) => {
    const queryFn = jest.fn( ( ) => Promise.resolve( { page: 1 } ) );
    renderProbe( queryClient, queryFn );

    expect( await screen.findByText( "pages: 1" ) ).toBeVisible( );
    expect(
      queryClient.getQueryData( authenticatedQueryKey( QUERY_KEY, { userLoggedIn: true } ) ),
    ).toEqual( { pages: [{ page: 1 }], pageParams: [undefined] } );
  } );

  it( "aborts the request when the list unmounts mid-fetch", async ( ) => {
    let signal: AbortSignal | undefined;
    const queryFn = jest.fn( ( _context: unknown, opts: { signal?: AbortSignal } ) => {
      ( { signal } = opts );
      return new Promise<Page>( ( ) => { } );
    } );
    const { unmount } = renderProbe( queryClient, queryFn );
    await waitFor( ( ) => expect( queryFn ).toHaveBeenCalled( ) );
    expect( signal?.aborted ).toBe( false );

    unmount( );

    expect( signal?.aborted ).toBe( true );
  } );
} );
