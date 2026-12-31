import type { UseQueryResult } from "@tanstack/react-query";
import fetchExemplarIdentifications from "api/exemplarIdentifications";
import { fetchSimilarSpecies } from "api/identifications";
import { fetchMonthOfYearHistogram } from "api/observations";
import { fetchMatchTaxon } from "api/taxa";
import { fetchHasUserObservedTaxon } from "api/users";
import i18n from "i18next";
import { RealmContext } from "providers/contexts";
import { useEffect, useRef, useState } from "react";
import useAuthenticatedQueries from "sharedHooks/useAuthenticatedQueries";
import useAuthenticatedQuery from "sharedHooks/useAuthenticatedQuery";
import useCurrentUser from "sharedHooks/useCurrentUser";
import useFeatureFlag from "sharedHooks/useFeatureFlag";
import { FeatureFlag } from "stores/createFeatureFlagSlice";

import { isSpeciesOrBelow } from "./deriveMatchState";
import { showsOtherMatches, showsSeasonality } from "./modules/visibility";
import { topIdTip } from "./noteText";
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
  idTips: {},
  failed: false,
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
  const notesAllowed = communityNotesEnabled
    && ( appLanguageIsEnglish || communityNotesNonEnglishEnabled );
  // Only Community notes shows these, and only for a species
  const exemplarIdentificationsEnabled = taxonEnabled
    && state?.kind === "species"
    && notesAllowed;
  const exemplarIdentificationsQuery = useAuthenticatedQuery(
    ["fetchExemplarIdentifications", taxonId],
    optsWithAuth => ( taxonId
      ? fetchExemplarIdentifications( taxonId, optsWithAuth )
      : Promise.resolve( [] ) ),
    {
      ...MATCH_QUERY_OPTIONS,
      enabled: exemplarIdentificationsEnabled,
      // Choosing another match reuses the notes its ID tip came from
      staleTime: Infinity,
    },
  );

  // ID tips for the other matches, each fetched once its card is about to be
  // seen. One request each: asking about several taxa at once ranks their notes
  // together, which can leave a taxon out
  const [idTipsRequested, setIdTipsRequested] = useState<number[]>( [] );
  const requestIdTips = ( taxonIds: number[] ) => setIdTipsRequested( requested => {
    const added = taxonIds.filter( id => !requested.includes( id ) );
    return added.length > 0
      ? [...requested, ...added]
      : requested;
  } );
  const idTipsEnabled = online && notesAllowed && showsOtherMatches( state );
  // Only species: a group's notes can be about just one species in it
  const idTipTaxonIds = idTipsEnabled
    ? state.otherMatches
      .filter( ( { taxon } ) => isSpeciesOrBelow( taxon ) )
      .map( ( { taxon } ) => taxon.id )
      .filter( id => id !== undefined )
    : [];
  const idTipQueries = useAuthenticatedQueries( {
    queries: idTipTaxonIds.map( id => ( {
      // Shared with Community notes, which shows the same notes if the person
      // chooses this match
      queryKey: ["fetchExemplarIdentifications", id],
      queryFn: ( optsWithAuth: { api_token: string | null } ) => (
        fetchExemplarIdentifications( id, optsWithAuth )
      ),
      ...MATCH_QUERY_OPTIONS,
      enabled: idTipsRequested.includes( id ),
      // Optional, so not worth the usual two or three
      retry: 1,
      select: topIdTip,
      staleTime: Infinity,
    } ) ),
  } );
  const idTips: MatchV2Data["idTips"] = {};
  idTipTaxonIds.forEach( ( id, index ) => {
    const query = idTipQueries[index];
    // Notes already in the cache show without being asked for
    idTips[id] = toLoadable( query.isEnabled || query.isSuccess, query );
  } );

  const data: MatchV2Data = {
    taxon: toLoadable( taxonEnabled, taxonQuery ),
    similarSpecies: toLoadable( similarSpeciesEnabled, similarSpeciesQuery ),
    monthCounts: toLoadable( monthCountsEnabled, monthCountsQuery ),
    hasUserObservedTaxon: toLoadable( hasUserObservedTaxonEnabled, hasUserObservedTaxonQuery ),
    exemplarIdentifications: toLoadable(
      exemplarIdentificationsEnabled,
      exemplarIdentificationsQuery,
    ),
    idTips,
    failed: ( taxonEnabled && taxonQuery.isError )
      || ( similarSpeciesEnabled && similarSpeciesQuery.isError )
      || ( monthCountsEnabled && monthCountsQuery.isError )
      || ( hasUserObservedTaxonEnabled && hasUserObservedTaxonQuery.isError )
      || ( exemplarIdentificationsEnabled && exemplarIdentificationsQuery.isError ),
  };

  // Retry reruns the AI too, so the refetch waits for its answer: fetching at
  // once would ask about a taxon the screen is about to drop. cancelRefetch
  // false joins the fetch a query that just came back already started
  const [refetchRequests, setRefetchRequests] = useState( 0 );
  const refetchesDone = useRef( 0 );
  const { refetch: refetchTaxon } = taxonQuery;
  const { refetch: refetchSimilarSpecies } = similarSpeciesQuery;
  const { refetch: refetchMonthCounts } = monthCountsQuery;
  const { refetch: refetchHasUserObservedTaxon } = hasUserObservedTaxonQuery;
  const { refetch: refetchExemplarIdentifications } = exemplarIdentificationsQuery;
  const aiAnswering = !!state?.isLoading;
  useEffect( ( ) => {
    if ( refetchesDone.current === refetchRequests || aiAnswering ) return;
    refetchesDone.current = refetchRequests;
    if ( taxonEnabled ) refetchTaxon( { cancelRefetch: false } );
    if ( similarSpeciesEnabled ) refetchSimilarSpecies( { cancelRefetch: false } );
    if ( monthCountsEnabled ) refetchMonthCounts( { cancelRefetch: false } );
    if ( hasUserObservedTaxonEnabled ) refetchHasUserObservedTaxon( { cancelRefetch: false } );
    if ( exemplarIdentificationsEnabled ) {
      refetchExemplarIdentifications( { cancelRefetch: false } );
    }
    idTipQueries
      .filter( query => query.isEnabled )
      .forEach( query => query.refetch( { cancelRefetch: false } ) );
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
    idTipQueries,
  ] );

  // Refetches everything, loaded or not: retry refreshes the whole screen
  const refetch = ( ) => {
    if ( online ) setRefetchRequests( count => count + 1 );
  };

  return { data, refetch, requestIdTips };
};

export default useMatchV2Data;
