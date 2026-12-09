import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import about from "components/Match/V2/modules/About";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";
import { logFirebaseEvent } from "sharedHelpers/tracking";
import { openExternalWebBrowser } from "sharedHelpers/util";

jest.mock( "sharedHelpers/tracking", ( ) => ( {
  ...jest.requireActual( "sharedHelpers/tracking" ),
  logFirebaseEvent: jest.fn( ),
} ) );

jest.mock( "sharedHelpers/util", ( ) => ( {
  ...jest.requireActual( "sharedHelpers/util" ),
  openExternalWebBrowser: jest.fn( ),
} ) );

const suggestion = ( id, rankLevel ) => ( {
  combined_score: 90,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10 );
const GENUS = suggestion( 2, 20 );

const WIKIPEDIA_URL = "https://en.wikipedia.org/wiki/Clintonia_andrewsiana";

const observation = {
  uuid: "obs-1",
  photos: [{ uri: "https://example.com/photo.jpg" }],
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
  serverFailed: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

const taxonData = ( status, taxon ) => ( {
  ...NO_MATCH_V2_DATA,
  taxon: { status, data: taxon },
} );

const wikipediaTaxon = overrides => ( {
  ...SPECIES.taxon,
  wikipedia_summary: "<p><b>Clintonia andrewsiana</b> is a lily &amp; a wildflower.</p>",
  wikipedia_url: WIKIPEDIA_URL,
  ...overrides,
} );

const showModule = data => render(
  <MatchV2Provider
    state={stateWith( { match: SPECIES } )}
    data={data}
    observation={observation}
    actions={{}}
  >
    <about.Component />
  </MatchV2Provider>,
);

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "About", ( ) => {
  it( "shows the summary as plain text, cut to four lines", ( ) => {
    showModule( taxonData( "success", wikipediaTaxon( ) ) );
    const summary = screen.getByTestId( "MatchV2.about.summary" );
    expect( summary ).toHaveTextContent( "Clintonia andrewsiana is a lily & a wildflower." );
    expect( summary ).toHaveProp( "numberOfLines", 4 );
  } );

  it( "logs open_wikipedia and opens the article from the link", async ( ) => {
    showModule( taxonData( "success", wikipediaTaxon( ) ) );
    await userEvent.setup( ).press( screen.getByTestId( "MatchV2.about.wikipedia" ) );
    expect( logFirebaseEvent ).toHaveBeenCalledTimes( 1 );
    expect( logFirebaseEvent ).toHaveBeenCalledWith( "open_wikipedia" );
    expect( openExternalWebBrowser ).toHaveBeenCalledWith( WIKIPEDIA_URL );
  } );

  it( "leaves out the link without a Wikipedia URL", ( ) => {
    showModule( taxonData( "success", wikipediaTaxon( { wikipedia_url: null } ) ) );
    expect( screen.getByTestId( "MatchV2.module.about" ) ).toBeVisible( );
    expect( screen.queryByTestId( "MatchV2.about.wikipedia" ) ).not.toBeOnTheScreen( );
  } );

  it( "keeps a summary that loaded when a retry fails", ( ) => {
    showModule( taxonData( "error", wikipediaTaxon( ) ) );
    expect( screen.getByTestId( "MatchV2.module.about" ) ).toBeVisible( );
  } );

  it.each( [
    ["nothing is fetched", NO_MATCH_V2_DATA],
    ["the taxon is loading", taxonData( "loading" )],
    ["the taxon failed to load", taxonData( "error" )],
    ["the API has no such taxon", taxonData( "success", null )],
    ["there is no summary", taxonData( "success", wikipediaTaxon( { wikipedia_summary: null } ) )],
    [
      "the summary has no text",
      taxonData( "success", wikipediaTaxon( { wikipedia_summary: "<p> </p>" } ) ),
    ],
  ] )( "shows nothing when %s", ( _label, data ) => {
    showModule( data );
    expect( screen.queryByTestId( "MatchV2.module.about" ) ).not.toBeOnTheScreen( );
  } );

  it.each( [
    ["species", true, { match: SPECIES }],
    ["higher rank", true, { match: GENUS }],
    ["no ID", false, { }],
    ["the person's own ID", false, { match: SPECIES, userSelectedTaxon: SPECIES.taxon }],
    ["offline", false, { match: SPECIES, isOffline: true }],
  ] )( "for %s, visible is %s", ( _label, visible, overrides ) => {
    expect( about.isVisible( stateWith( overrides ) ) ).toBe( visible );
  } );
} );
