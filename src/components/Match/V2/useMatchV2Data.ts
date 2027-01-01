import type { UseQueryResult } from "@tanstack/react-query";
import fetchExemplarIdentifications from "api/exemplarIdentifications";
import { fetchSimilarSpecies } from "api/identifications";
import { fetchMonthOfYearHistogram } from "api/observations";
import { fetchMatchTaxon } from "api/taxa";
import { fetchHasUserObservedTaxon } from "api/users";
import i18n from "i18next";
import { RealmContext } from "providers/contexts";
import { useEffect, useRef, useState } from "react";
import isNetworkError from "sharedHelpers/isNetworkError";
import useAuthenticatedQuery from "sharedHooks/useAuthenticatedQuery";
import useCurrentUser from "sharedHooks/useCurrentUser";
import useFeatureFlag from "sharedHooks/useFeatureFlag";
import { FeatureFlag } from "stores/createFeatureFlagSlice";

import { showsSeasonality } from "./modules/visibility";
import saveMatchTaxa from "./saveMatchTaxa";
import type { Loadable, MatchV2Data, MatchV2State } from "./types";

const { useRealm } = RealmContext;

// What the modules see with no data, in tests and before anything's fetched
export const NO_MATCH_V2_DATA: MatchV2Data = {
  taxon: { status: "idle" },
  similarSpecies: { status: "idle" },
  monthCounts: { status: "idle" },
  hasUserObservedTaxon: { status: "idle" },
  exemplarIdentifications: { status: "idle" },
  unreachable: false,
};

// The screen only changes when the person retries (MOB-2043), so nothing
// refetches on its own. Without networkMode "always", a request made after
// the connection drops would wait and load by itself on reconnect
const MATCH_QUERY_OPTIONS = {
  networkMode: "always",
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
  const realm = useRealm( );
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
    async optsWithAuth => {
      // Never runs without a taxon: `enabled` and the retry below both need
      // one. The check is for TypeScript
      if ( !taxonId ) return null;
      const response = await fetchMatchTaxon( taxonId, localeParams, optsWithAuth );
      const taxon = response && "results" in response
        ? response.results[0] ?? null
        : null;
      if ( taxon ) saveMatchTaxa( realm, [taxon] );
      return taxon;
    },
    { ...MATCH_QUERY_OPTIONS, enabled: taxonEnabled },
  );

  // Look-alikes for Often mistaken for, which only shows for species
  const similarSpeciesEnabled = online
    && state?.kind === "species"
    && !!taxonId;
  const similarSpeciesQuery = useAuthenticatedQuery(
    ["fetchSimilarSpecies", taxonId],
    async optsWithAuth => {
      // Never runs without a taxon: `enabled` needs one. The check is for
      // TypeScript
      if ( !taxonId ) return null;
      const response = await fetchSimilarSpecies(
        taxonId,
        localeParams,
        optsWithAuth,
      );
      if ( !response || !( "results" in response ) ) return null;
      saveMatchTaxa( realm, response.results.map( ( { taxon } ) => taxon ) );
      return response.results;
    },
    { ...MATCH_QUERY_OPTIONS, enabled: similarSpeciesEnabled },
  );

  // Monthly counts for When it's seen, from the same verifiable observations as
  // the map in Where it's seen
  const monthCountsEnabled = online && showsSeasonality( state ) && !!taxonId;
  const monthCountsParams = { taxon_id: taxonId, verifiable: true };
  const monthCountsQuery = useAuthenticatedQuery(
    ["fetchMonthOfYearHistogram", monthCountsParams],
    async optsWithAuth => {
      const response = await fetchMonthOfYearHistogram( monthCountsParams, optsWithAuth );
      if ( !response || !( "results" in response ) ) return null;
      const { month_of_year: countsByMonth } = response.results;
      return Array.from( { length: 12 }, ( _, index ) => countsByMonth[index + 1] ?? 0 );
    },
    { ...MATCH_QUERY_OPTIONS, enabled: monthCountsEnabled },
  );

  // Whether the person has observed the species, for showing the 'New' chip.
  // Only a signed-in person has observations to look up, and the chip doesn't show
  // for a human
  const userId = currentUser?.id;
  const hasUserObservedTaxonEnabled = online
    && !!userId
    && state?.kind === "species"
    && !state.isHuman
    && !!taxonId;
  const hasUserObservedTaxonQuery = useAuthenticatedQuery(
    ["fetchHasUserObservedTaxon", userId, taxonId],
    async optsWithAuth => {
      if ( !userId || !taxonId ) return false;
      return fetchHasUserObservedTaxon( userId, taxonId, optsWithAuth );
    },
    { ...MATCH_QUERY_OPTIONS, enabled: hasUserObservedTaxonEnabled, gcTime: 0 },
  );

  // Community notes are behind a flag, and a second one outside English: the
  // notes aren't translated (MOB-2024)
  const communityNotesEnabled = useFeatureFlag( FeatureFlag.MatchCommunityNotesEnabled );
  const communityNotesNonEnglishEnabled = useFeatureFlag(
    FeatureFlag.MatchCommunityNotesNonEnglishEnabled,
  );
  const appLanguageIsEnglish = ( i18n?.language ?? "en" ).split( "-" )[0] === "en";
  // Only Community notes shows these, and only for a species
  const exemplarIdentificationsEnabled = taxonEnabled
    && state?.kind === "species"
    && communityNotesEnabled
    && ( appLanguageIsEnglish || communityNotesNonEnglishEnabled );
  const exemplarIdentificationsQuery = useAuthenticatedQuery(
    ["fetchExemplarIdentifications", taxonId],
    optsWithAuth => ( taxonId
      ? fetchExemplarIdentifications( taxonId, optsWithAuth )
      : Promise.resolve( [] ) ),
    { ...MATCH_QUERY_OPTIONS, enabled: exemplarIdentificationsEnabled },
  );

  const data: MatchV2Data = {
    taxon: toLoadable( taxonEnabled, taxonQuery ),
    similarSpecies: toLoadable( similarSpeciesEnabled, similarSpeciesQuery ),
    monthCounts: toLoadable( monthCountsEnabled, monthCountsQuery ),
    hasUserObservedTaxon: toLoadable( hasUserObservedTaxonEnabled, hasUserObservedTaxonQuery ),
    exemplarIdentifications: toLoadable(
      exemplarIdentificationsEnabled,
      exemplarIdentificationsQuery,
    ),
    unreachable: ( taxonEnabled && isNetworkError( taxonQuery.error ) )
      || ( similarSpeciesEnabled && isNetworkError( similarSpeciesQuery.error ) )
      || ( monthCountsEnabled && isNetworkError( monthCountsQuery.error ) )
      || ( hasUserObservedTaxonEnabled && isNetworkError( hasUserObservedTaxonQuery.error ) )
      || ( exemplarIdentificationsEnabled
        && isNetworkError( exemplarIdentificationsQuery.error ) ),
  };

  // Retry can rerun the AI too, so the refetch waits for its answer: fetching
  // at once could ask about a taxon the screen is about to drop. cancelRefetch
  // false joins the fetch a query that just came back already started
  const [refetchRequests, setRefetchRequests] = useState( 0 );
  const refetchesDone = useRef( 0 );
  // Each refetch( ) caller waits here until the refetches it asked for settle
  const refetchWaiters = useRef<( ( ) => void )[]>( [] );
  const { refetch: refetchTaxon } = taxonQuery;
  const { refetch: refetchSimilarSpecies } = similarSpeciesQuery;
  const { refetch: refetchMonthCounts } = monthCountsQuery;
  const { refetch: refetchHasUserObservedTaxon } = hasUserObservedTaxonQuery;
  const { refetch: refetchExemplarIdentifications } = exemplarIdentificationsQuery;
  const aiAnswering = !!state?.isLoading;
  useEffect( ( ) => {
    if ( refetchesDone.current === refetchRequests || aiAnswering ) return;
    refetchesDone.current = refetchRequests;
    const refetches: Promise<unknown>[] = [];
    if ( taxonEnabled ) refetches.push( refetchTaxon( { cancelRefetch: false } ) );
    if ( similarSpeciesEnabled ) {
      refetches.push( refetchSimilarSpecies( { cancelRefetch: false } ) );
    }
    if ( monthCountsEnabled ) refetches.push( refetchMonthCounts( { cancelRefetch: false } ) );
    if ( hasUserObservedTaxonEnabled ) {
      refetches.push( refetchHasUserObservedTaxon( { cancelRefetch: false } ) );
    }
    if ( exemplarIdentificationsEnabled ) {
      refetches.push( refetchExemplarIdentifications( { cancelRefetch: false } ) );
    }
    const waiters = refetchWaiters.current;
    refetchWaiters.current = [];
    Promise.allSettled( refetches ).then( ( ) => waiters.forEach( resolve => resolve( ) ) );
  }, [
    refetchRequests,
    aiAnswering,
    taxonEnabled,
    refetchTaxon,
    similarSpeciesEnabled,
    refetchSimilarSpecies,
    monthCountsEnabled,
    refetchMonthCounts,
    hasUserObservedTaxonEnabled,
    refetchHasUserObservedTaxon,
    exemplarIdentificationsEnabled,
    refetchExemplarIdentifications,
  ] );

  // Refetches everything, loaded or not: retry refreshes the whole screen.
  // Resolves once the refetches settle. Whether the screen is online is read
  // on the next render, since a retry records the connection just before this
  const refetch = ( ) => new Promise<void>( resolve => {
    refetchWaiters.current.push( resolve );
    setRefetchRequests( count => count + 1 );
  } );

  return { data, refetch };
};

export default useMatchV2Data;
