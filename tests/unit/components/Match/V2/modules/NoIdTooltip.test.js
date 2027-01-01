import deriveMatchState from "components/Match/V2/deriveMatchState";
import noIdTooltipModule from "components/Match/V2/modules/NoIdTooltip";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10, 95 );
const GENUS = suggestion( 2, 20, 85 );

const photoObservation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};
const soundObservation = {
  ...photoObservation,
  photos: [],
  soundCount: 1,
};

const stateWith = ( { observation = photoObservation, ...overrides } ) => deriveMatchState( {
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

const { isVisible } = noIdTooltipModule;

describe( "NoIdTooltip visibility", ( ) => {
  it.each( [
    ["a photo with no results", { }],
    ["a sound-only observation", { observation: soundObservation }],
    ["offline", { isOffline: true, usingOfflineSuggestions: true }],
  ] )( "shows for %s", ( _description, overrides ) => {
    expect( isVisible( stateWith( overrides ) ) ).toBe( true );
  } );

  it.each( [
    ["the AI named a species", { match: SPECIES }],
    ["the AI named a higher rank", { match: GENUS }],
    ["the person chose an ID", { userSelectedTaxon: SPECIES.taxon }],
    ["the AI is still answering", { isLoading: true }],
    // MOB-2072 gives this state its own message
    ["the AI wasn't confident", { otherMatches: [GENUS] }],
  ] )( "is hidden when %s", ( _description, overrides ) => {
    expect( isVisible( stateWith( overrides ) ) ).toBe( false );
  } );
} );
