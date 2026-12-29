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
  "queryKey" | "queryFn"
> & {
  allowAnonymousJWT?: boolean;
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

type Retry = UseQueryOptions<unknown, Error>["retry"];

// A caller's retry rule can only rule retries out; reactQueryRetry still has
// the final say (e.g. no retrying a 404 or a 503)
const authenticatedRetry = (
  retry: Retry,
  queryKey: QueryKey,
): Retry => {
  if ( retry === false ) return false;
  return ( failureCount: number, error: Error ) => {
    let callerAllows = true;
    if ( typeof retry === "function" ) {
      callerAllows = retry( failureCount, error );
    } else if ( typeof retry === "number" ) {
      callerAllows = failureCount < retry;
    }
    return callerAllows && reactQueryRetry( failureCount, error, { queryKey } );
  };
};

// Whether the user is signed in, or null until the check finishes
export const useUserLoggedIn = ( ): boolean | null => {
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

  return userLoggedIn;
};

// Turns one authenticated query into useQuery options, for useQuery or an
// entry in useQueries
export const authenticatedQueryOptions = <TQueryFnData, TData>(
  queryKey: QueryKey,
  queryFunction: QueryFunction<TQueryFnData>,
  queryOptions: AuthenticatedQueryOptions<TQueryFnData, TData>,
  userLoggedIn: boolean | null,
): UseQueryOptions<TQueryFnData, Error, TData> => {
  const {
    allowAnonymousJWT,
    enabled,
    retry,
    retryDelay,
    ...options
  } = queryOptions;

  return {
    ...options,
    // The results will probably be different depending on whether the user is
    // signed in or we wouldn't be using useAuthenticatedQuery in the first
    // place, so we need to redo this request if the auth state changed
    queryKey: authenticatedQueryKey( queryKey, {
      allowAnonymousJWT,
      userLoggedIn,
    } ),
    queryFn: async ( ) => {
      // Note, getJWT() takes care of fetching a new token if the existing
      // one is expired. We *could* store the token in state with useState if
      // fetching from RNSInfo becomes a performance issue
      const apiToken = await getJWT( allowAnonymousJWT );
      return queryFunction( { api_token: apiToken } );
    },
    retry: authenticatedRetry( retry, queryKey ),
    retryDelay: retryDelay ?? handleRetryDelay,
    // Authenticated queries should not run until we know whether or not the
    // user is signed in
    enabled: userLoggedIn === LOGGED_IN_UNKNOWN
      ? false
      : enabled,
  };
};

// Should work like React Query's useQuery except it calls the queryFunction
// with an object that includes the JWT.
// The cache key is not the queryKey you pass: auth state is appended to it. invalidateQueries
// prefix-matches and still works, but getQueryData, setQueryData and getQueryState need the
// key built with authenticatedQueryKey, or they find nothing.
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
  const userLoggedIn = useUserLoggedIn( );
  return useQuery(
    authenticatedQueryOptions( queryKey, queryFunction, queryOptions, userLoggedIn ),
  );
}

export default useAuthenticatedQuery;
