import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import MatchV2Modules from "components/Match/V2/MatchV2Modules";
import learnMore from "components/Match/V2/modules/LearnMore";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = ( id, rankLevel ) => ( {
  combined_score: 90,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10 );
const SUBSPECIES = suggestion( 2, 5 );
const GENUS = suggestion( 3, 20 );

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

const showModule = state => {
  const actions = { openTaxonDetails: jest.fn( ) };
  render(
    <MatchV2Provider
      state={state}
      data={NO_MATCH_V2_DATA}
      observation={observation}
      actions={actions}
    >
      <learnMore.Component />
    </MatchV2Provider>,
  );
  return actions;
};

// A loaded taxon with a Wikipedia summary
const DATA_WITH_SUMMARY = {
  ...NO_MATCH_V2_DATA,
  taxon: {
    status: "success",
    data: {
      wikipedia_summary: "A wildflower.",
      wikipedia_url: "https://en.wikipedia.org/wiki/Wildflower",
    },
  },
};

// Community notes only shows with something to show
const DATA_WITH_SUMMARY_AND_NOTES = {
  ...DATA_WITH_SUMMARY,
  exemplarIdentifications: {
    status: "success",
    data: [{ id: 11, identification: { body: "Check the hindwing.", user: { login: "a" } } }],
  },
};

// The modules shown, top to bottom
const shownModules = state => {
  render(
    <MatchV2Provider
      state={state}
      data={DATA_WITH_SUMMARY_AND_NOTES}
      observation={observation}
      actions={{}}
    >
      <MatchV2Modules />
    </MatchV2Provider>,
  );
  return screen.queryAllByTestId( /^MatchV2\.module\./ )
    .map( element => element.props.testID.replace( "MatchV2.module.", "" ) );
};

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "Learn more", ( ) => {
  it( "says species at species rank and opens Taxon Details", async ( ) => {
    const actions = showModule( stateWith( { match: SPECIES } ) );
    await userEvent.setup( ).press( screen.getByText( "LEARN MORE ABOUT THIS SPECIES" ) );
    expect( actions.openTaxonDetails ).toHaveBeenCalledWith( );
  } );

  it( "says species below species rank", ( ) => {
    showModule( stateWith( { match: SUBSPECIES } ) );
    expect( screen.getByText( "LEARN MORE ABOUT THIS SPECIES" ) ).toBeVisible( );
  } );

  it( "says group above species rank", ( ) => {
    showModule( stateWith( { match: GENUS } ) );
    expect( screen.getByText( "LEARN MORE ABOUT THIS GROUP" ) ).toBeVisible( );
  } );

  it.each( [
    ["species", true, { match: SPECIES }],
    ["higher rank", true, { match: GENUS }],
    ["no ID", false, { }],
    ["the person's own ID", false, { match: SPECIES, userSelectedTaxon: SPECIES.taxon }],
    ["offline", false, { match: SPECIES, isOffline: true }],
  ] )( "for %s, visible is %s", ( _label, visible, overrides ) => {
    expect( learnMore.isVisible( stateWith( overrides ) ) ).toBe( visible );
  } );

  it( "sits right below Community Notes at species rank", ( ) => {
    const shown = shownModules( stateWith( { match: SPECIES } ) );
    expect( shown ).toContain( "communityNotes" );
    expect( shown.indexOf( "learnMore" ) ).toBe( shown.indexOf( "communityNotes" ) + 1 );
  } );

  it( "sits right below About at a higher rank", ( ) => {
    const shown = shownModules( stateWith( { match: GENUS } ) );
    expect( shown ).not.toContain( "communityNotes" );
    expect( shown.indexOf( "learnMore" ) ).toBe( shown.indexOf( "about" ) + 1 );
  } );
} );
