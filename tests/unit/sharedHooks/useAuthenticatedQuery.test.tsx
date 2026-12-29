// Before the sensitive-info mock, which requires this module as it loads
import "components/LoginSignUp/AuthenticationService";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { Text } from "react-native";
import { setItem } from "react-native-sensitive-info";
import type {
  AuthenticatedQueryOptions,
  QueryFunction,
} from "sharedHooks/useAuthenticatedQuery";
import useAuthenticatedQuery, { authenticatedQueryKey } from "sharedHooks/useAuthenticatedQuery";

const mockReactQueryRetry = jest.fn( );
jest.mock( "sharedHelpers/logging", ( ) => ( {
  ...jest.requireActual( "sharedHelpers/logging" ),
  reactQueryRetry: ( ...args: unknown[] ) => mockReactQueryRetry( ...args ),
} ) );

const QUERY_KEY = ["useAuthenticatedQueryTest"];
const loggedInKey = authenticatedQueryKey( QUERY_KEY, { userLoggedIn: true } );

const signIn = async ( ) => {
  await setItem( "accessToken", "access-token", { service: "app" } );
  await setItem( "jwtToken", "test-jwt", { service: "app" } );
  await setItem( "jwtGeneratedAt", Date.now( ).toString( ), { service: "app" } );
};

interface ProbeProps {
  queryFn: QueryFunction<string>;
  options?: AuthenticatedQueryOptions<string>;
}

const Probe = ( { queryFn, options }: ProbeProps ) => {
  const { data, isError } = useAuthenticatedQuery( QUERY_KEY, queryFn, options );
  const text = isError
    ? "error"
    : data ?? "no data";
  return <Text>{text}</Text>;
};

const renderProbe = (
  queryClient: QueryClient,
  queryFn: QueryFunction<string>,
  options?: AuthenticatedQueryOptions<string>,
) => render(
  <QueryClientProvider client={queryClient}>
    <Probe queryFn={queryFn} options={options} />
  </QueryClientProvider>,
);

class PhotoResizeError extends Error {}

describe( "useAuthenticatedQuery", ( ) => {
  let queryClient: QueryClient;

  beforeEach( async ( ) => {
    mockReactQueryRetry.mockReset( );
    queryClient = new QueryClient( { defaultOptions: { queries: { gcTime: Infinity } } } );
    await signIn( );
  } );

  afterEach( ( ) => {
    queryClient.clear( );
    jest.restoreAllMocks( );
  } );

  describe( "retry", ( ) => {
    const failingQueryFn = ( error = new Error( "nope" ) ) => jest.fn(
      ( ): Promise<string> => Promise.reject( error ),
    );
    // Keeps retries instant; also shows a caller's retryDelay is used
    const retryDelay = jest.fn( ( ) => 0 );

    it( "doesn't retry when the caller's rule says no, though reactQueryRetry would", async ( ) => {
      mockReactQueryRetry.mockReturnValue( true );
      const error = new PhotoResizeError( "couldn't resize" );
      const queryFn = failingQueryFn( error );
      const retry = jest.fn(
        ( _failureCount: number, e: Error ) => !( e instanceof PhotoResizeError ),
      );

      renderProbe( queryClient, queryFn, { retry, retryDelay } );

      expect( await screen.findByText( "error" ) ).toBeVisible( );
      expect( queryFn ).toHaveBeenCalledTimes( 1 );
      expect( retry ).toHaveBeenCalledWith( 0, error );
    } );

    it( "defers to reactQueryRetry when the caller's rule says yes", async ( ) => {
      mockReactQueryRetry.mockImplementation( failureCount => failureCount < 2 );
      const queryFn = failingQueryFn( );

      renderProbe( queryClient, queryFn, { retry: ( ) => true, retryDelay } );

      expect( await screen.findByText( "error" ) ).toBeVisible( );
      expect( queryFn ).toHaveBeenCalledTimes( 3 );
      expect( retryDelay ).toHaveBeenCalled( );
    } );

    it( "doesn't retry when reactQueryRetry says no, whatever the caller's rule", async ( ) => {
      mockReactQueryRetry.mockReturnValue( false );
      const queryFn = failingQueryFn( );

      renderProbe( queryClient, queryFn, { retry: true, retryDelay } );

      expect( await screen.findByText( "error" ) ).toBeVisible( );
      expect( queryFn ).toHaveBeenCalledTimes( 1 );
    } );

    it( "retries at most the number of times the caller gives", async ( ) => {
      mockReactQueryRetry.mockReturnValue( true );
      const queryFn = failingQueryFn( );

      renderProbe( queryClient, queryFn, { retry: 1, retryDelay } );

      expect( await screen.findByText( "error" ) ).toBeVisible( );
      expect( queryFn ).toHaveBeenCalledTimes( 2 );
    } );

    it( "doesn't retry with retry: false", async ( ) => {
      mockReactQueryRetry.mockReturnValue( true );
      const queryFn = failingQueryFn( );

      renderProbe( queryClient, queryFn, { retry: false, retryDelay } );

      expect( await screen.findByText( "error" ) ).toBeVisible( );
      expect( queryFn ).toHaveBeenCalledTimes( 1 );
    } );
  } );

  describe( "options", ( ) => {
    // Compile-time only: fails tsc when value isn't assignable to T
    const expectType = <T, >( value: T ) => value;

    // The types here are the test: tsc fails if the hook's options narrow
    // back down or select stops changing the data type
    const SelectProbe = ( ) => {
      const { data } = useAuthenticatedQuery(
        QUERY_KEY,
        async ( ) => ["a", "b", "c"],
        {
          select: letters => letters.length,
          enabled: query => query.state.dataUpdateCount < 10,
          refetchInterval: ( ) => false,
          retry: ( failureCount: number, error: Error ) => !!error && failureCount < 1,
        },
      );
      expectType<number | undefined>( data );
      // @ts-expect-error select turned the string[] into a number
      expectType<string[] | undefined>( data );
      return <Text>{data ?? "no data"}</Text>;
    };

    it( "returns the data select makes, with function enabled and refetchInterval", async ( ) => {
      render(
        <QueryClientProvider client={queryClient}>
          <SelectProbe />
        </QueryClientProvider>,
      );

      expect( await screen.findByText( "3" ) ).toBeVisible( );
    } );

    it( "doesn't run when an enabled function returns false", async ( ) => {
      const queryFn = jest.fn( ( ) => Promise.resolve( "fresh" ) );

      renderProbe( queryClient, queryFn, { enabled: ( ) => false } );

      // Once the login check settles the query exists, but it hasn't started
      await waitFor( ( ) => {
        expect( queryClient.getQueryState( loggedInKey ) ).toBeDefined( );
      } );
      expect( queryClient.getQueryState( loggedInKey )?.fetchStatus ).toEqual( "idle" );
      expect( queryFn ).not.toHaveBeenCalled( );
    } );
  } );
} );
