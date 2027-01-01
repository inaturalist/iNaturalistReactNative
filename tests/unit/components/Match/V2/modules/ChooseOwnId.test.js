import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import chooseOwnIdModule from "components/Match/V2/modules/ChooseOwnId";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10, 80 );
const GENUS = suggestion( 2, 20, 60 );
const OTHER_SPECIES = suggestion( 3, 10, 10 );
const HUMAN = suggestion( 43584, 10, 90 );
const OWN_ID = { id: 99, name: "Picked", rank_level: 10 };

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

const { isVisible, Component: ChooseOwnId } = chooseOwnIdModule;

const showModule = ( state, actions = {} ) => render(
  <MatchV2Provider
    state={state}
    data={NO_MATCH_V2_DATA}
    observation={observation}
    actions={actions}
  >
    <ChooseOwnId />
  </MatchV2Provider>,
);

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "Choose your own ID", ( ) => {
  it.each( [
    ["a species match has no other matches", { match: SPECIES }],
    ["a higher-rank match has no other matches", { match: GENUS }],
    ["the AI found nothing", { }],
    ["the person picked a group", { selectedIconicTaxon: { id: 47126, name: "Plantae" } }],
    ["the AI only had unconfident matches", { otherMatches: [OTHER_SPECIES] }],
    ["the person chose an ID after the AI found nothing", { userSelectedTaxon: OWN_ID }],
    ["the person chose an ID and there are other matches", {
      match: SPECIES, otherMatches: [OTHER_SPECIES], userSelectedTaxon: OWN_ID,
    }],
    ["the person chose human", { match: SPECIES, userSelectedTaxon: HUMAN.taxon }],
  ] )( "stands alone when %s", ( _description, overrides ) => {
    expect( isVisible( stateWith( overrides ) ) ).toBe( true );
  } );

  it.each( [
    ["a species match has other matches", { match: SPECIES, otherMatches: [OTHER_SPECIES] }],
    ["a higher-rank match has other matches", { match: GENUS, otherMatches: [OTHER_SPECIES] }],
    ["the AI's result is human", { match: HUMAN }],
  ] )( "doesn't stand alone when %s", ( _description, overrides ) => {
    expect( isVisible( stateWith( overrides ) ) ).toBe( false );
  } );

  it.each( [
    ["CHOOSE YOUR OWN ID", "for the AI's result", { match: SPECIES }],
    ["CHOOSE ANOTHER ID", "once the person chose an ID", { userSelectedTaxon: OWN_ID }],
  ] )( "says %s %s, and opens taxon search", async ( label, _description, overrides ) => {
    const actions = { openTaxonSearch: jest.fn( ) };
    showModule( stateWith( overrides ), actions );
    await userEvent.press( screen.getByText( label ) );
    expect( actions.openTaxonSearch ).toHaveBeenCalledTimes( 1 );
  } );
} );
