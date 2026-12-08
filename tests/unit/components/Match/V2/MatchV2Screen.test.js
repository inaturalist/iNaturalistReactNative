import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import MatchV2Screen from "components/Match/V2/MatchV2Screen";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10, 95 );
const OTHER = suggestion( 3, 10, 40 );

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
  otherMatches: [OTHER],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverFailed: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

const makeActions = ( ) => ( {
  save: jest.fn( ),
  discard: jest.fn( ),
  goBack: jest.fn( ),
  editObservation: jest.fn( ),
} );

const showScreen = ( state, actions = makeActions( ) ) => {
  render(
    <MatchV2Provider
      state={state}
      data={NO_MATCH_V2_DATA}
      observation={observation}
      actions={actions}
    >
      <MatchV2Screen />
    </MatchV2Provider>,
  );
  return actions;
};

// The modules shown, top to bottom
const shownModules = ( ) => screen.queryAllByTestId( /^MatchV2\.module\./ )
  .map( element => element.props.testID.replace( "MatchV2.module.", "" ) );

beforeAll( async ( ) => {
  await initI18next( );
} );

// TODO(MOB-2079): delete with useSimilarSpeciesData once #4327 lands; the
// screen then gets NO_MATCH_V2_DATA, where every field is idle
jest.mock( "components/Match/V2/useSimilarSpeciesData", ( ) => ( {
  __esModule: true,
  default: ( ) => ( {
    data: { similarSpecies: { status: "idle" }, failed: false },
  } ),
} ) );

describe( "MatchV2Screen", ( ) => {
  it( "asks for the group in no ID, without listing the unconfident matches", ( ) => {
    showScreen( stateWith( { } ) );
    const shown = shownModules( );
    expect( shown ).toContain( "iconicPicker" );
    expect( shown ).not.toContain( "otherMatches" );
  } );

  it( "hides other matches when there aren't any", ( ) => {
    showScreen( stateWith( { match: SPECIES, otherMatches: [] } ) );
    expect( shownModules( ) ).not.toContain( "otherMatches" );
  } );

  it( "offline, hides the online-only modules and shows the banner", ( ) => {
    showScreen( stateWith( { match: SPECIES, isOffline: true } ) );
    const shown = shownModules( );
    expect( shown ).toContain( "offlineBanner" );
    expect( shown ).toContain( "whereSeen" );
    ["about", "communityNotes", "learnMore", "whenSeen", "oftenMistaken"].forEach( key => {
      expect( shown ).not.toContain( key );
    } );
  } );

  it( "shows the banner when the server failed while online", ( ) => {
    showScreen( stateWith( { match: SPECIES, serverFailed: true } ) );
    expect( shownModules( ) ).toContain( "offlineBanner" );
  } );

  it( "moves Your observation up when data was missing at the start", ( ) => {
    showScreen( stateWith( { match: SPECIES, startedWithMissingData: true } ) );
    expect( shownModules( ).slice( 0, 4 ) )
      .toEqual( ["photos", "header", "otherMatches", "yourObservation"] );
  } );

  it( "keeps the top buttons and footer outside the scrolling list", ( ) => {
    showScreen( stateWith( { match: SPECIES } ) );
    const scroll = screen.getByTestId( "MatchV2.scroll" );
    expect( scroll ).not.toContainElement( screen.getByTestId( "MatchV2.back" ) );
    expect( scroll ).not.toContainElement( screen.getByTestId( "MatchV2.edit" ) );
    expect( scroll ).not.toContainElement( screen.getByText( "SAVE" ) );
  } );

  it( "saves and discards through the footer", async ( ) => {
    const user = userEvent.setup( );
    const actions = showScreen( stateWith( { match: SPECIES } ) );
    await user.press( screen.getByText( "SAVE" ) );
    expect( actions.save ).toHaveBeenCalled( );
    await user.press( screen.getByText( "DISCARD" ) );
    expect( actions.discard ).toHaveBeenCalled( );
  } );

  it( "goes back and edits through the top bar", async ( ) => {
    const user = userEvent.setup( );
    const actions = showScreen( stateWith( { match: SPECIES } ) );
    await user.press( screen.getByLabelText( "Go back" ) );
    expect( actions.goBack ).toHaveBeenCalled( );
    await user.press( screen.getByLabelText( "Edit" ) );
    expect( actions.editObservation ).toHaveBeenCalled( );
  } );
} );
