import { render, screen } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import whenSeenModule from "components/Match/V2/modules/WhenSeen";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const { Component: WhenSeen, isVisible } = whenSeenModule;

const HUMAN_ID = 43584;
const suggestion = ( id, rankLevel ) => ( {
  combined_score: 90,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );
const SPECIES = suggestion( 1, 10 );
const GENUS = suggestion( 2, 20 );

const COUNTS = [10, 9, 16, 26, 24, 37, 97, 132, 106, 67, 30, 13];

const observationAt = location => ( {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location,
  observedOn: "2026-11-25",
  captive: false,
} );
const LOCATED = observationAt( { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" } );
const UNLOCATED = observationAt( null );

const stateWith = ( overrides, observation = LOCATED ) => deriveMatchState( {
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

// `monthCounts` is the Loadable the module reads from the screen's data
const showModule = ( monthCounts, observation = LOCATED ) => render(
  <MatchV2Provider
    state={stateWith( { match: SPECIES }, observation )}
    data={{ ...NO_MATCH_V2_DATA, monthCounts }}
    observation={observation}
    actions={{}}
  >
    <WhenSeen />
  </MatchV2Provider>,
);

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "When it's seen", ( ) => {
  it.each( [
    ["a species", true, { match: SPECIES }],
    ["a higher rank", true, { match: GENUS }],
    ["a human", false, { match: suggestion( HUMAN_ID, 10 ) }],
    ["no ID", false, { }],
    ["the person's own ID", false, { match: SPECIES, userSelectedTaxon: SPECIES.taxon }],
    ["a species offline", false, { match: SPECIES, isOffline: true }],
  ] )( "for %s, visible is %s", ( _label, visible, overrides ) => {
    expect( isVisible( stateWith( overrides ) ) ).toBe( visible );
  } );

  it( "charts the monthly counts", ( ) => {
    showModule( { status: "success", data: COUNTS } );
    expect( screen.getByLabelText( /with the most in August/ ) ).toBeVisible( );
  } );

  it( "has no heading when there's a location", ( ) => {
    showModule( { status: "success", data: COUNTS } );
    expect( screen.getByTestId( "SeasonalityChart" ) ).toBeVisible( );
    expect( screen.queryByText( "When it’s seen" ) ).not.toBeOnTheScreen( );
  } );

  it( "shows its own heading without a location", ( ) => {
    showModule( { status: "success", data: COUNTS }, UNLOCATED );
    expect( screen.getByText( "When it’s seen" ) ).toBeVisible( );
  } );

  it( "shows a spinner while the counts load", ( ) => {
    showModule( { status: "loading" } );
    expect( screen.getByRole( "progressbar" ) ).toBeVisible( );
  } );

  it( "keeps the chart when a retry fails", ( ) => {
    showModule( { status: "error", data: COUNTS } );
    expect( screen.getByTestId( "SeasonalityChart" ) ).toBeVisible( );
  } );

  it.each( [
    ["they didn't load", { status: "error" }],
    ["the response had no results", { status: "success", data: null }],
    ["every month is zero", { status: "success", data: Array( 12 ).fill( 0 ) }],
  ] )( "shows nothing, not even the heading, when %s", ( _label, monthCounts ) => {
    showModule( monthCounts, UNLOCATED );
    expect( screen.toJSON( ) ).toBeNull( );
  } );
} );
