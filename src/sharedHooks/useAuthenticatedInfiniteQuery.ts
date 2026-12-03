import { useRoute } from "@react-navigation/native";
import type {
  InfiniteData,
  QueryKey,
  UseInfiniteQueryOptions,
  UseInfiniteQueryResult,
} from "@tanstack/react-query";
import { useInfiniteQuery } from "@tanstack/react-query";
import { handleRetryDelay } from "sharedHelpers/logging";
import type { AuthenticatedApiOpts } from "sharedHooks/useAuthenticatedQuery";
import {
  authenticatedApiOpts,
  authenticatedEnabled,
  authenticatedQueryKey,
  authenticatedRetry,
  useUserLoggedIn,
} from "sharedHooks/useAuthenticatedQuery";

// pageParam is undefined for the first page unless initialPageParam is set
export type InfiniteQueryFunction<TQueryFnData, TPageParam> = (
  context: { pageParam: TPageParam | undefined },
  options: AuthenticatedApiOpts,
) => Promise<TQueryFnData>;

export type AuthenticatedInfiniteQueryOptions<TQueryFnData, TPageParam> = Omit<
  UseInfiniteQueryOptions<
    TQueryFnData,
    Error,
    InfiniteData<TQueryFnData, TPageParam | undefined>,
    QueryKey,
    TPageParam | undefined
  >,
  "queryKey" | "queryFn" | "initialPageParam"
> & {
  allowAnonymousJWT?: boolean;
  initialPageParam?: TPageParam;
}

// Should work like React Query's useInfiniteQuery except it calls the
// queryFunction with the page param and an object that includes the JWT.
// Same token, key, retry and login handling as useAuthenticatedQuery.
// The implementation is typed with unknown data because React Query's
// queryFn context can't resolve while TPageParam is still a type parameter
function useAuthenticatedInfiniteQuery<TQueryFnData, TPageParam = number>(
  queryKey: QueryKey,
  queryFunction: InfiniteQueryFunction<TQueryFnData, TPageParam>,
  queryOptions: AuthenticatedInfiniteQueryOptions<TQueryFnData, TPageParam>,
): UseInfiniteQueryResult<InfiniteData<TQueryFnData, TPageParam | undefined>, Error>;
function useAuthenticatedInfiniteQuery(
  queryKey: QueryKey,
  queryFunction: InfiniteQueryFunction<unknown, unknown>,
  queryOptions: AuthenticatedInfiniteQueryOptions<unknown, unknown>,
): UseInfiniteQueryResult<InfiniteData<unknown, unknown>, Error> {
  const route = useRoute( );
  const userLoggedIn = useUserLoggedIn( );
  const {
    allowAnonymousJWT,
    enabled,
    initialPageParam,
    retry,
    retryDelay,
    ...options
  } = queryOptions;

  return useInfiniteQuery( {
    ...options,
    queryKey: authenticatedQueryKey( queryKey, {
      allowAnonymousJWT,
      userLoggedIn,
    } ),
    // Only pageParam is passed on, so the rest of React Query's context
    // can't end up in request params
    queryFn: async context => queryFunction(
      { pageParam: context.pageParam },
      await authenticatedApiOpts( context, allowAnonymousJWT ),
    ),
    initialPageParam,
    retry: authenticatedRetry( retry, queryKey, {
      routeName: route?.name,
      routeParams: route?.params,
    } ),
    retryDelay: retryDelay ?? handleRetryDelay,
    enabled: authenticatedEnabled( enabled, userLoggedIn ),
  } );
}

export default useAuthenticatedInfiniteQuery;
