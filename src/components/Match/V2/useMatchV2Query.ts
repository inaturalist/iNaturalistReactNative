import type { QueryKey } from "@tanstack/react-query";
import { useEffect } from "react";
import type {
  AuthenticatedQueryOptions,
  QueryFunction,
} from "sharedHooks/useAuthenticatedQuery";
import useAuthenticatedQuery from "sharedHooks/useAuthenticatedQuery";

import { useMatchV2 } from "./MatchV2Context";
import { useRetryRegistry } from "./retryRegistry";

// useAuthenticatedQuery for a Match V2 module. Key it for what it fetches so
// other screens share the cache. It doesn't fetch while the screen is offline
// and doesn't refetch on its own: the screen only changes when the person
// retries (MOB-2043), and a failed fetch is refetched then
const useMatchV2Query = <Response>(
  queryKey: QueryKey,
  queryFunction: QueryFunction<Response>,
  queryOptions: AuthenticatedQueryOptions<Response> = {},
) => {
  const { state } = useMatchV2( );
  const result = useAuthenticatedQuery( queryKey, queryFunction, {
    ...queryOptions,
    enabled: ( queryOptions.enabled ?? true ) && !state.isOffline,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  } );

  const registry = useRetryRegistry( );
  const { isError, refetch } = result;
  useEffect(
    ( ) => ( isError
      ? registry.register( refetch )
      : undefined ),
    [registry, isError, refetch],
  );

  return result;
};

export default useMatchV2Query;
