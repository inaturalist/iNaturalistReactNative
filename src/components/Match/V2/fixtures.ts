// Ready-made Match V2 states for tests and the UI library's fixture gallery.
// App code, since the gallery ships in debug builds, so no jest or faker here
import type { ApiSuggestion, ApiTaxon } from "api/types";
import bundledImageUrl from "sharedHelpers/bundledImageUrl";

import deriveMatchState from "./deriveMatchState";
import type { MatchKind, MatchV2Observation, MatchV2State } from "./types";

// Where the AI's answer comes from
export type MatchV2FixtureConnection =
  | "online"
  // The server couldn't be reached while the phone was connected, so the
  // on-device model answered
  | "offlineResultWhileOnline"
  | "offline";

export interface MatchV2FixtureOptions {
  kind: MatchKind;
  // Defaults to "online"
  connection?: MatchV2FixtureConnection;
  // The observation has no location and no date. Media is never missing
  missingData?: boolean;
  // The AI is still answering
  loading?: boolean;
}

export interface MatchV2Fixture {
  state: MatchV2State;
  observation: MatchV2Observation;
}

const taxon = (
  id: number,
  name: string,
  preferredCommonName: string,
  rank: string,
  rankLevel: number,
): ApiTaxon => ( {
  id,
  name,
  preferred_common_name: preferredCommonName,
  rank,
  rank_level: rankLevel,
  iconic_taxon_name: "Insecta",
} );

// Real taxa, so modules that fetch by ID show real data in the gallery
const MONARCH = taxon( 48662, "Danaus plexippus", "Monarch", "species", 10 );
const DANAUS = taxon( 48663, "Danaus", "Tiger Milkweed Butterflies", "genus", 20 );
const QUEEN = taxon( 51743, "Danaus gilippus", "Queen", "species", 10 );
const SOLDIER = taxon( 50065, "Danaus eresimus", "Soldier", "species", 10 );
const VICEROY = taxon( 58586, "Limenitis archippus", "Viceroy", "species", 10 );

const suggestion = ( suggestionTaxon: ApiTaxon, score: number ): ApiSuggestion => ( {
  taxon: suggestionTaxon,
  combined_score: score,
} );

const COMPLETE_OBSERVATION: MatchV2Observation = {
  uuid: "match-v2-fixture",
  photos: [{
    uri: bundledImageUrl( require( "images/onboarding/impact_moth.jpg" ) ),
  }],
  soundCount: 0,
  mediaCount: 1,
  location: {
    latitude: 36.6177,
    longitude: -121.9166,
    placeGuess: "Pacific Grove, CA, USA",
    positional_accuracy: 10,
  },
  observedOn: "2026-11-25",
  captive: false,
};

// The AI's answer for each kind. userSelected keeps an AI match underneath
// the person's pick, as it would in the app
const AI_ANSWERS: Record<MatchKind, { match?: ApiSuggestion; otherMatches: ApiSuggestion[] }> = {
  species: {
    match: suggestion( MONARCH, 92 ),
    otherMatches: [suggestion( QUEEN, 41 ), suggestion( VICEROY, 23 )],
  },
  higherRank: {
    match: suggestion( DANAUS, 81 ),
    otherMatches: [suggestion( MONARCH, 48 ), suggestion( QUEEN, 37 )],
  },
  // Matches, but none confident enough to be the match
  noId: {
    otherMatches: [suggestion( QUEEN, 14 ), suggestion( VICEROY, 9 )],
  },
  userSelected: {
    match: suggestion( MONARCH, 92 ),
    otherMatches: [suggestion( QUEEN, 41 ), suggestion( SOLDIER, 23 )],
  },
};

const CONNECTION_FLAGS: Record<
  MatchV2FixtureConnection,
  Pick<MatchV2State, "isOffline" | "usingOfflineSuggestions" | "serverUnreachable">
> = {
  online: { isOffline: false, usingOfflineSuggestions: false, serverUnreachable: false },
  offlineResultWhileOnline: {
    isOffline: false,
    usingOfflineSuggestions: true,
    serverUnreachable: true,
  },
  offline: { isOffline: true, usingOfflineSuggestions: true, serverUnreachable: true },
};

// While the AI is answering there's no match yet, so the screen can only be
// no ID. Any other kind with loading isn't a state the app can be in
export const isRealMatchV2Fixture = ( { kind, loading }: MatchV2FixtureOptions ) => (
  !loading || kind === "noId"
);

export const matchV2Fixture = ( options: MatchV2FixtureOptions ): MatchV2Fixture => {
  const {
    kind,
    connection = "online",
    missingData = false,
    loading = false,
  } = options;
  // Throw rather than quietly build a different kind than the caller asked for
  if ( !isRealMatchV2Fixture( options ) ) {
    throw new Error( `Match V2 can't be ${kind} while the AI is still answering` );
  }
  const observation: MatchV2Observation = missingData
    ? { ...COMPLETE_OBSERVATION, location: null, observedOn: null }
    : { ...COMPLETE_OBSERVATION };
  const answer: { match?: ApiSuggestion; otherMatches: ApiSuggestion[] } = loading
    ? { otherMatches: [] }
    : AI_ANSWERS[kind];
  const state = deriveMatchState( {
    observation,
    ...answer,
    userSelectedTaxon: kind === "userSelected"
      ? VICEROY
      : undefined,
    isLoading: loading,
    ...CONNECTION_FLAGS[connection],
    isRetrying: false,
    isFetchingLocation: false,
    // The data is the same when the result appears as when the screen opens
    startedWithMissingData: missingData,
  } );
  return { state, observation };
};

const KINDS: MatchKind[] = ["species", "higherRank", "noId", "userSelected"];
const CONNECTIONS: MatchV2FixtureConnection[] = ["online", "offlineResultWhileOnline", "offline"];

// Every combination matchV2Fixture accepts
export const ALL_MATCH_V2_FIXTURE_OPTIONS: MatchV2FixtureOptions[] = KINDS.flatMap(
  kind => CONNECTIONS.flatMap( connection => [false, true].flatMap(
    missingData => [false, true].map( loading => ( {
      kind,
      connection,
      missingData,
      loading,
    } ) ),
  ) ),
).filter( isRealMatchV2Fixture );

export interface NamedMatchV2Fixture {
  name: string;
  options: MatchV2FixtureOptions;
}

// For the fixture gallery. Not translated: only shown in the debug UI library
export const NAMED_MATCH_V2_FIXTURES: NamedMatchV2Fixture[] = [
  { name: "Species", options: { kind: "species" } },
  { name: "Species, offline", options: { kind: "species", connection: "offline" } },
  {
    name: "Species, server unreachable",
    options: { kind: "species", connection: "offlineResultWhileOnline" },
  },
  { name: "Species, missing data", options: { kind: "species", missingData: true } },
  { name: "Higher rank", options: { kind: "higherRank" } },
  { name: "Higher rank, offline", options: { kind: "higherRank", connection: "offline" } },
  { name: "No ID", options: { kind: "noId" } },
  { name: "No ID, loading", options: { kind: "noId", loading: true } },
  {
    name: "No ID, loading offline, missing data",
    options: {
      kind: "noId",
      connection: "offline",
      missingData: true,
      loading: true,
    },
  },
  { name: "Your own ID", options: { kind: "userSelected" } },
];
