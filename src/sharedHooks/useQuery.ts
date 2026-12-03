import type {
  QueryKey,
  UseQueryOptions,
  UseQueryResult,
} from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { handleRetryDelay } from "sharedHelpers/logging";
import { authenticatedRetry } from "sharedHooks/useAuthenticatedQuery";

// Pass signal on in the API opts so the request can be aborted
export type NonAuthenticatedQueryFunction<Response>
  = ( options: { signal: AbortSignal } ) => Promise<Response>;

export type NonAuthenticatedQueryOptions<TQueryFnData, TData = TQueryFnData> = Omit<
  UseQueryOptions<TQueryFnData, Error, TData>,
  "queryKey" | "queryFn"
>;

// Should work like React Query's useQuery, with the same retry handling as
// useAuthenticatedQuery but no JWT and no wait for the login check
const useNonAuthenticatedQuery = <TQueryFnData, TData = TQueryFnData>(
  queryKey: QueryKey,
  queryFunction: NonAuthenticatedQueryFunction<TQueryFnData>,
  queryOptions: NonAuthenticatedQueryOptions<TQueryFnData, TData> = {},
): UseQueryResult<TData, Error> => {
  const { retry, retryDelay, ...options } = queryOptions;

  return useQuery( {
    ...options,
    queryKey,
    // Reading signal tells React Query to abort the request when the query
    // is cancelled or loses its last observer
    queryFn: ( { signal } ) => queryFunction( { signal } ),
    retry: authenticatedRetry( retry, queryKey ),
    retryDelay: retryDelay ?? handleRetryDelay,
  } );
};

export default useNonAuthenticatedQuery;
