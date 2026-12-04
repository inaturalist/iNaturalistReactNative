import type { UseQueryResult } from "@tanstack/react-query";
import { fetchMatchTaxon } from "api/taxa";
import i18n from "i18next";
import useAuthenticatedQuery from "sharedHooks/useAuthenticatedQuery";
import useCurrentUser from "sharedHooks/useCurrentUser";

import type { Loadable, MatchV2Data, MatchV2State } from "./types";

// What the modules see with no data, in tests and before anything's fetched
export const NO_MATCH_V2_DATA: MatchV2Data = {
  taxon: { status: "idle" },
  failed: false,
};

// The screen only changes when the person retries (MOB-2043), so nothing
// refetches on its own
const MATCH_QUERY_OPTIONS = {
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
} as const;

const toLoadable = <T>( enabled: boolean, query: UseQueryResult<T> ): Loadable<T> => {
  if ( !enabled ) return { status: "idle" };
  if ( query.isError ) return { status: "error", data: query.data };
  if ( query.isSuccess ) return { status: "success", data: query.data };
  return { status: "loading" };
};

// Every query the modules need, so retry can refetch all of them. Nothing is
// fetched while the screen is offline, or without a state (V1)
const useMatchV2Data = ( state: MatchV2State | undefined ) => {
  const currentUser = useCurrentUser( );
  const online = !!state && !state.isOffline;
  // Signed out, ask for the app's language. Signed in, leave locale out so the
  // API uses the account's language
  const localeParams = currentUser
    ? {}
    : { locale: i18n?.language ?? "en" };

  const taxonId = state?.taxon?.id;
  const taxonEnabled = online && !!taxonId;
  const taxonQuery = useAuthenticatedQuery(
    ["fetchMatchTaxon", taxonId],
    optsWithAuth => ( taxonId
      ? fetchMatchTaxon( taxonId, localeParams, optsWithAuth )
      : Promise.resolve( null ) ),
    { ...MATCH_QUERY_OPTIONS, enabled: taxonEnabled },
  );

  const data: MatchV2Data = {
    taxon: toLoadable( taxonEnabled, taxonQuery ),
    failed: taxonEnabled && taxonQuery.isError,
  };

  // Refetches everything, loaded or not: retry refreshes the whole screen
  const refetch = ( ) => {
    if ( taxonEnabled ) taxonQuery.refetch( );
  };

  return { data, refetch };
};

export default useMatchV2Data;
