import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import MatchV2Screen from "components/Match/V2/MatchV2Screen";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10, 95 );
const GENUS = suggestion( 2, 20, 85 );

const completeObservation = {
  uuid: "obs-1",
  photos: [{ uri: "https://example.com/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const stateWith = ( { observation = completeObservation, ...overrides } ) => deriveMatchState( {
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

const makeActions = ( ) => ( {
  save: jest.fn( ),
  discard: jest.fn( ),
  openTaxonSearch: jest.fn( ),
} );

const mountInProvider = ( state, children, actions = makeActions( ) ) => {
  render(
    <MatchV2Provider state={state} observation={completeObservation} actions={actions}>
      {children}
    </MatchV2Provider>,
  );
  return actions;
};

const showScreen = ( state, actions ) => mountInProvider( state, <MatchV2Screen />, actions );

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "Match V2 header", ( ) => {
  it.each( [
    ["a species match", { match: SPECIES }],
    ["a higher-rank match", { match: GENUS }],
  ] )( "shows the taxon and its match %% for %s, with no Edit", ( _description, overrides ) => {
    showScreen( stateWith( overrides ) );
    expect( screen.getByTestId( `MatchV2.taxon.${overrides.match.taxon.id}` ) ).toBeVisible( );
    expect( screen.getByTestId( "MatchV2.confidence" ) ).toBeVisible( );
    expect( screen.queryByTestId( "MatchV2.editId" ) ).toBeNull( );
  } );

  it( "shows Edit instead of a match % for the person's own ID, opening search", async ( ) => {
    const user = userEvent.setup( );
    const actions = showScreen( stateWith( { match: SPECIES, userSelectedTaxon: GENUS.taxon } ) );
    expect( screen.getByTestId( `MatchV2.taxon.${GENUS.taxon.id}` ) ).toBeVisible( );
    expect( screen.queryByTestId( "MatchV2.confidence" ) ).toBeNull( );
    await user.press( screen.getByTestId( "MatchV2.editId" ) );
    expect( actions.openTaxonSearch ).toHaveBeenCalled( );
  } );

  it( "isn't shown with no ID", ( ) => {
    showScreen( stateWith( { } ) );
    expect( screen.queryByTestId( "MatchV2.module.header" ) ).toBeNull( );
  } );
} );
