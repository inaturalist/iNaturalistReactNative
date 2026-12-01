import type { QueryKey, UseQueryResult } from "@tanstack/react-query";
import { useQueries } from "@tanstack/react-query";
import type {
  AuthenticatedQueryOptions,
  QueryFunction,
} from "sharedHooks/useAuthenticatedQuery";
import {
  authenticatedQueryOptions,
  useUserLoggedIn,
} from "sharedHooks/useAuthenticatedQuery";

export type AuthenticatedQueriesEntry<TQueryFnData, TData = TQueryFnData>
  = AuthenticatedQueryOptions<TQueryFnData, TData> & {
    queryKey: QueryKey;
    queryFn: QueryFunction<TQueryFnData>;
  };

interface AuthenticatedQueriesOptions<TQueryFnData, TData, TCombinedResult> {
  queries: readonly AuthenticatedQueriesEntry<TQueryFnData, TData>[];
  combine?: ( results: UseQueryResult<TData, Error>[] ) => TCombinedResult;
}

// useQueries for authenticated queries: each entry works like a single
// useAuthenticatedQuery, but login state is checked once for all of them.
// The implementation is typed with unknown data because React Query's
// useQueries types can't resolve while TData is still a type parameter
function useAuthenticatedQueries<
  TQueryFnData,
  TData = TQueryFnData,
  TCombinedResult = UseQueryResult<TData, Error>[],
>(
  options: AuthenticatedQueriesOptions<TQueryFnData, TData, TCombinedResult>,
): TCombinedResult;
function useAuthenticatedQueries( {
  queries,
  combine,
}: AuthenticatedQueriesOptions<unknown, unknown, unknown> ): unknown {
  const userLoggedIn = useUserLoggedIn( );

  return useQueries( {
    queries: queries.map( ( { queryKey, queryFn, ...options } ) => authenticatedQueryOptions(
      queryKey,
      queryFn,
      options,
      userLoggedIn,
    ) ),
    combine,
  } );
}

export default useAuthenticatedQueries;
