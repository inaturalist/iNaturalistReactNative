// TODO(MOB-2079): stand-in for useMatchV2Data until #4327 lands. It follows
// that hook's shape, so moving it there is:
// - copy the query block below into useMatchV2Data, with its imports and
//   `const realm = useRealm( )`
// - copy the `similarSpecies` field of SimilarSpeciesData below into
//   MatchV2Data in types.ts, and add it to NO_MATCH_V2_DATA as idle
// - add `similarSpeciesQuery` to `failed` and to the refetch effect
// - in the taxon query, save the taxon too: `if ( taxon ) saveMatchTaxa(
//   realm, [taxon] )` before returning it. ApiMatchTaxon extends
//   ApiTaxonPersistable, so it fits saveMatchTaxa as is
// - in OftenMistaken, read `data` from useMatchV2( ) instead of this hook
// - delete this file, moving its test into useMatchV2Data.test.js
import type { UseQueryResult } from "@tanstack/react-query";
import { fetchSimilarSpecies } from "api/identifications";
import type { ApiSimilarSpecies } from "api/types";
import i18n from "i18next";
import { RealmContext } from "providers/contexts";
import useAuthenticatedQuery from "sharedHooks/useAuthenticatedQuery";
import useCurrentUser from "sharedHooks/useCurrentUser";

import saveMatchTaxa from "./saveMatchTaxa";
import type { MatchV2State } from "./types";

const { useRealm } = RealmContext;

// Already in types.ts after #4327
interface Loadable<T> {
  status: "idle" | "loading" | "success" | "error";
  data?: T;
}

// The part of MatchV2Data (types.ts after #4327) this hook fills
interface SimilarSpeciesData {
  // Look-alikes of the taxon the screen is about, for Often mistaken for
  // (MOB-2028). Null when the response had no results
  similarSpecies: Loadable<ApiSimilarSpecies[] | null>;
  // Some of it didn't load, so the retry banner shows (MOB-2043)
  failed: boolean;
}

// Already in useMatchV2Data after #4327
const MATCH_QUERY_OPTIONS = {
  networkMode: "always",
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
} as const;

// Already in useMatchV2Data after #4327
const toLoadable = <T>( enabled: boolean, query: UseQueryResult<T> ): Loadable<T> => {
  if ( !enabled ) return { status: "idle" };
  if ( query.isError ) return { status: "error", data: query.data };
  if ( query.isSuccess ) return { status: "success", data: query.data };
  return { status: "loading" };
};

const useSimilarSpeciesData = ( state: MatchV2State | undefined ) => {
  const realm = useRealm( );
  const currentUser = useCurrentUser( );
  const online = !!state && !state.isOffline;
  // Signed out, ask for the app's language. Signed in, leave locale out so the
  // API uses the account's language
  const localeParams = currentUser
    ? {}
    : { locale: i18n?.language ?? "en" };

  // --- Copy into useMatchV2Data: start ---
  // Look-alikes for Often mistaken for (MOB-2028), which only shows for species
  const similarSpeciesTaxonId = state?.taxon?.id;
  const similarSpeciesEnabled = online
    && state?.kind === "species"
    && !!similarSpeciesTaxonId;
  const similarSpeciesQuery = useAuthenticatedQuery(
    ["fetchSimilarSpecies", similarSpeciesTaxonId],
    async optsWithAuth => {
      // Never runs without a taxon: `enabled` needs one. The check is for
      // TypeScript
      if ( !similarSpeciesTaxonId ) return null;
      const response = await fetchSimilarSpecies(
        similarSpeciesTaxonId,
        localeParams,
        optsWithAuth,
      );
      if ( !response || !( "results" in response ) ) return null;
      saveMatchTaxa( realm, response.results.map( ( { taxon } ) => taxon ) );
      return response.results;
    },
    { ...MATCH_QUERY_OPTIONS, enabled: similarSpeciesEnabled },
  );
  // --- Copy into useMatchV2Data: end ---

  const data: SimilarSpeciesData = {
    similarSpecies: toLoadable( similarSpeciesEnabled, similarSpeciesQuery ),
    failed: similarSpeciesEnabled && similarSpeciesQuery.isError,
  };

  return { data };
};

export default useSimilarSpeciesData;
