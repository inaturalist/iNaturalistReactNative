import deriveMatchState from "components/Match/V2/deriveMatchState";
import { showsNewChip } from "components/Match/V2/modules/NewChip";

const suggestion = ( id, rankLevel ) => ( {
  combined_score: 90,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10 );
const GENUS = suggestion( 2, 20 );
const HUMAN = suggestion( 43584, 10 );

const observation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const stateWith = overrides => deriveMatchState( {
  observation,
  otherMatches: [],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverUnreachable: false,
  isRetrying: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

const NOT_OBSERVED = { status: "success", data: false };

describe( "showsNewChip", ( ) => {
  it( "is true for a species match the person hasn't observed", ( ) => {
    expect( showsNewChip( stateWith( { match: SPECIES } ), NOT_OBSERVED ) ).toBe( true );
  } );

  it.each( [
    ["they've observed", { status: "success", data: true }],
    ["the lookup is loading", { status: "loading" }],
    ["the lookup failed", { status: "error" }],
    ["there's no lookup, offline or signed out", { status: "idle" }],
  ] )( "is false for a species match when %s", ( _description, hasUserObservedTaxon ) => {
    expect( showsNewChip( stateWith( { match: SPECIES } ), hasUserObservedTaxon ) ).toBe( false );
  } );

  it.each( [
    ["a higher-rank match", { match: GENUS }],
    ["the person's own species ID", { userSelectedTaxon: SPECIES.taxon }],
    ["a human match", { match: HUMAN }],
    ["no ID", { }],
  ] )( "is false for %s, even if not observed", ( _description, overrides ) => {
    expect( showsNewChip( stateWith( overrides ), NOT_OBSERVED ) ).toBe( false );
  } );
} );
