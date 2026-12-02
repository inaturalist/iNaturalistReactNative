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
  const { data } = useAuthenticatedQuery( QUERY_KEY, queryFn, options );
  return <Text>{data ?? "no data"}</Text>;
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

describe( "useAuthenticatedQuery", ( ) => {
  let queryClient: QueryClient;

  beforeEach( async ( ) => {
    queryClient = new QueryClient( { defaultOptions: { queries: { gcTime: Infinity } } } );
    await signIn( );
  } );

  afterEach( ( ) => {
    queryClient.clear( );
    jest.restoreAllMocks( );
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
