import type {
  QueryKey,
  UseQueryOptions,
  UseQueryResult,
} from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { getJWT, isLoggedIn } from "components/LoginSignUp/AuthenticationService";
import { useEffect, useState } from "react";
import { handleRetryDelay, reactQueryRetry } from "sharedHelpers/logging";

const LOGGED_IN_UNKNOWN = null;

export type AuthenticatedQueryOptions<TQueryFnData, TData = TQueryFnData> = Omit<
  UseQueryOptions<TQueryFnData, Error, TData>,
  "queryKey" | "queryFn" | "retry"
> & {
  allowAnonymousJWT?: boolean;
  retry?: boolean;
}

// The cache key useAuthenticatedQuery actually uses. Exported so code that writes to the cache
// directly (e.g. queryClient.setQueryData) can match it
export const authenticatedQueryKey = (
  queryKey: QueryKey,
  { allowAnonymousJWT, userLoggedIn }: {
    allowAnonymousJWT?: boolean;
    userLoggedIn: boolean | null;
  },
): QueryKey => [...queryKey, allowAnonymousJWT, userLoggedIn];

export type QueryFunction<Response>
  = ( options: { api_token: string | null } ) => Promise<Response>;

// Should work like React Query's useQuery except it calls the queryFunction
// with an object that includes the JWT.
// Overloads rather than a TData = TQueryFnData default, which leaves TData
// unresolved whenever a call already fails type checking
function useAuthenticatedQuery<TQueryFnData>(
  queryKey: QueryKey,
  queryFunction: QueryFunction<TQueryFnData>,
  queryOptions?: AuthenticatedQueryOptions<TQueryFnData>,
): UseQueryResult<TQueryFnData, Error>;
function useAuthenticatedQuery<TQueryFnData, TData>(
  queryKey: QueryKey,
  queryFunction: QueryFunction<TQueryFnData>,
  queryOptions: AuthenticatedQueryOptions<TQueryFnData, TData>
    & { select: ( data: TQueryFnData ) => TData },
): UseQueryResult<TData, Error>;
function useAuthenticatedQuery<TQueryFnData, TData>(
  queryKey: QueryKey,
  queryFunction: QueryFunction<TQueryFnData>,
  queryOptions: AuthenticatedQueryOptions<TQueryFnData, TData> = {},
): UseQueryResult<TData, Error> {
  const [userLoggedIn, setUserLoggedIn] = useState<boolean | null>( LOGGED_IN_UNKNOWN );

  useEffect( ( ) => {
    const checkAuth = async ( ) => {
      try {
        const result = await isLoggedIn( );
        setUserLoggedIn( result );
      } catch ( error ) {
        console.warn( "Auth check failed:", error );
        setUserLoggedIn( false );
      }
    };

    checkAuth( );
  }, [] );

  const {
    allowAnonymousJWT,
    enabled,
    retry,
    ...options
  } = queryOptions;

  // The results will probably be different depending on whether the user is
  // signed in or we wouldn't be using useAuthenticatedQuery in the first
  // place, so we need to redo this request if the auth state changed
  const authQueryKey = authenticatedQueryKey( queryKey, {
    allowAnonymousJWT,
    userLoggedIn,
  } );

  return useQuery( {
    ...options,
    queryKey: authQueryKey,
    queryFn: async ( ) => {
      // Note, getJWT() takes care of fetching a new token if the existing
      // one is expired. We *could* store the token in state with useState if
      // fetching from RNSInfo becomes a performance issue
      const apiToken = await getJWT( allowAnonymousJWT );
      return queryFunction( { api_token: apiToken } );
    },
    retry: retry !== false
      ? ( failureCount, error ) => reactQueryRetry( failureCount, error, {
        queryKey,
      } )
      : false,
    retryDelay: ( failureCount, error ) => handleRetryDelay( failureCount, error ),
    // Authenticated queries should not run until we know whether or not the
    // user is signed in
    enabled: userLoggedIn === LOGGED_IN_UNKNOWN
      ? false
      : enabled,
  } );
}

export default useAuthenticatedQuery;
