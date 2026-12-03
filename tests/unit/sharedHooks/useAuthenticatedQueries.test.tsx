import type { UseQueryResult } from "@tanstack/react-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react-native";
import * as AuthenticationService from "components/LoginSignUp/AuthenticationService";
import React from "react";
import { Text } from "react-native";
import { setItem } from "react-native-sensitive-info";
import type { AuthenticatedQueriesEntry } from "sharedHooks/useAuthenticatedQueries";
import useAuthenticatedQueries from "sharedHooks/useAuthenticatedQueries";
import type { QueryFunction } from "sharedHooks/useAuthenticatedQuery";
import { authenticatedQueryKey } from "sharedHooks/useAuthenticatedQuery";

const mockReactQueryRetry = jest.fn( );
jest.mock( "sharedHelpers/logging", ( ) => ( {
  ...jest.requireActual( "sharedHelpers/logging" ),
  reactQueryRetry: ( ...args: unknown[] ) => mockReactQueryRetry( ...args ),
} ) );

const signIn = async ( ) => {
  await setItem( "accessToken", "access-token", { service: "app" } );
  await setItem( "jwtToken", "test-jwt", { service: "app" } );
  await setItem( "jwtGeneratedAt", Date.now( ).toString( ), { service: "app" } );
};

const describeResult = ( result: UseQueryResult<string, Error> ) => {
  if ( result.isError ) return "error";
  return result.data ?? "no data";
};

// Results seen by combine on each render, so tests can check the first one
let combinedResults: UseQueryResult<string, Error>[][] = [];

const combine = ( results: UseQueryResult<string, Error>[] ) => {
  combinedResults.push( results );
  return results.map( describeResult ).join( "," );
};

const Probe = ( { queries }: { queries: AuthenticatedQueriesEntry<string>[] } ) => {
  const combined = useAuthenticatedQueries( { queries, combine } );
  return <Text>{combined}</Text>;
};

const renderProbe = ( queryClient: QueryClient, queries: AuthenticatedQueriesEntry<string>[] ) => (
  render(
    <QueryClientProvider client={queryClient}>
      <Probe queries={queries} />
    </QueryClientProvider>,
  )
);

const resolvingQueryFn = ( value: string ) => jest.fn<
  ReturnType<QueryFunction<string>>,
  Parameters<QueryFunction<string>>
>( ( ) => Promise.resolve( value ) );

describe( "useAuthenticatedQueries", ( ) => {
  let queryClient: QueryClient;

  beforeEach( async ( ) => {
    combinedResults = [];
    mockReactQueryRetry.mockReset( );
    queryClient = new QueryClient( { defaultOptions: { queries: { gcTime: Infinity } } } );
    await signIn( );
  } );

  afterEach( ( ) => {
    queryClient.clear( );
    jest.restoreAllMocks( );
  } );

  it( "passes the token to each entry's fetch and keys each by login state", async ( ) => {
    await AuthenticationService.isLoggedIn( );
    const fetchA = resolvingQueryFn( "a" );
    const fetchB = resolvingQueryFn( "b" );

    renderProbe( queryClient, [
      { queryKey: ["a"], queryFn: fetchA },
      { queryKey: ["b"], queryFn: fetchB, allowAnonymousJWT: true },
    ] );

    expect( await screen.findByText( "a,b" ) ).toBeVisible( );
    const opts = { api_token: "test-jwt", signal: expect.any( AbortSignal ) };
    expect( fetchA ).toHaveBeenCalledWith( opts );
    expect( fetchB ).toHaveBeenCalledWith( opts );
    expect(
      queryClient.getQueryData( authenticatedQueryKey( ["a"], { userLoggedIn: true } ) ),
    ).toEqual( "a" );
    expect(
      queryClient.getQueryData( authenticatedQueryKey( ["b"], {
        allowAnonymousJWT: true,
        userLoggedIn: true,
      } ) ),
    ).toEqual( "b" );
  } );

  it( "runs nothing until login state is known, checking it once for all entries", async ( ) => {
    AuthenticationService.clearAuthCache( );
    const isLoggedIn = jest.spyOn( AuthenticationService, "isLoggedIn" );
    const fetches = [resolvingQueryFn( "a" ), resolvingQueryFn( "b" ), resolvingQueryFn( "c" )];

    renderProbe( queryClient, fetches.map( ( queryFn, i ) => ( { queryKey: [i], queryFn } ) ) );

    expect( combinedResults[0].map( r => r.fetchStatus ) ).toEqual( ["idle", "idle", "idle"] );
    fetches.forEach( queryFn => expect( queryFn ).not.toHaveBeenCalled( ) );
    expect( await screen.findByText( "a,b,c" ) ).toBeVisible( );
    expect( isLoggedIn ).toHaveBeenCalledTimes( 1 );
  } );

  it( "gives combine every entry's result", async ( ) => {
    renderProbe( queryClient, [
      { queryKey: ["a"], queryFn: resolvingQueryFn( "a" ) },
      { queryKey: ["b"], queryFn: resolvingQueryFn( "b" ), enabled: false },
      { queryKey: ["c"], queryFn: ( ) => Promise.reject( new Error( "nope" ) ), retry: false },
    ] );

    expect( await screen.findByText( "a,no data,error" ) ).toBeVisible( );
    expect( combinedResults[combinedResults.length - 1] ).toHaveLength( 3 );
  } );

  it( "doesn't retry an entry with retry: false while retrying the others", async ( ) => {
    mockReactQueryRetry.mockImplementation( failureCount => failureCount < 1 );
    const noRetry = jest.fn( ( ): Promise<string> => Promise.reject( new Error( "nope" ) ) );
    const defaultRetry = jest.fn( ( ): Promise<string> => Promise.reject( new Error( "nope" ) ) );
    const ruleRetry = jest.fn( ( ): Promise<string> => Promise.reject( new Error( "nope" ) ) );

    // retryDelay: 0 keeps retries instant
    renderProbe( queryClient, [
      {
        queryKey: ["noRetry"],
        queryFn: noRetry,
        retry: false,
        retryDelay: 0,
      },
      { queryKey: ["defaultRetry"], queryFn: defaultRetry, retryDelay: 0 },
      {
        queryKey: ["ruleRetry"],
        queryFn: ruleRetry,
        retry: ( ) => true,
        retryDelay: 0,
      },
    ] );

    expect( await screen.findByText( "error,error,error" ) ).toBeVisible( );
    expect( noRetry ).toHaveBeenCalledTimes( 1 );
    expect( defaultRetry ).toHaveBeenCalledTimes( 2 );
    expect( ruleRetry ).toHaveBeenCalledTimes( 2 );
  } );

  describe( "types", ( ) => {
    // Compile-time only: fails tsc when value isn't assignable to T
    const expectType = <T, >( value: T ) => value;

    const TypedProbe = ( ) => {
      const results = useAuthenticatedQueries( {
        queries: [1, 2].map( n => ( {
          queryKey: ["typed", n],
          queryFn: async ( ) => ( { id: n, name: `taxon ${n}` } ),
          select: ( taxon: { id: number; name: string } ) => taxon.name,
          retry: ( failureCount: number ) => failureCount < 1,
        } ) ),
      } );
      expectType<UseQueryResult<string, Error>[]>( results );

      const total = useAuthenticatedQueries( {
        queries: [1, 2].map( n => ( {
          queryKey: ["typed", "total", n],
          queryFn: async ( ) => n,
        } ) ),
        combine: numbers => numbers.reduce( ( sum, { data } ) => sum + ( data ?? 0 ), 0 ),
      } );
      expectType<number>( total );
      // @ts-expect-error combine returns a number
      expectType<string>( total );

      return <Text>{`${results.map( r => r.data ?? "" ).join( "," )} ${total}`}</Text>;
    };

    it( "types each result from select and the combined result from combine", async ( ) => {
      render(
        <QueryClientProvider client={queryClient}>
          <TypedProbe />
        </QueryClientProvider>,
      );

      expect( await screen.findByText( "taxon 1,taxon 2 3" ) ).toBeVisible( );
    } );
  } );
} );
