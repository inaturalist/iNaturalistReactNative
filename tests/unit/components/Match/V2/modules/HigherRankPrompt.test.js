import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import higherRankPromptModule from "components/Match/V2/modules/HigherRankPrompt";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10, 95 );
const GENUS = suggestion( 2, 20, 85 );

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

const { isVisible, Component: HigherRankPrompt } = higherRankPromptModule;

describe( "HigherRankPrompt", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( );
  } );

  it.each( [
    ["online", { match: GENUS }],
    ["offline", { match: GENUS, isOffline: true, usingOfflineSuggestions: true }],
  ] )( "shows for a higher-rank match %s", ( _description, overrides ) => {
    expect( isVisible( stateWith( overrides ) ) ).toBe( true );
  } );

  it.each( [
    ["the AI named a species", { match: SPECIES }],
    ["the AI found nothing", { }],
    ["the person chose an ID", { match: GENUS, userSelectedTaxon: SPECIES.taxon }],
    ["the AI is still answering", { isLoading: true }],
  ] )( "is hidden when %s", ( _description, overrides ) => {
    expect( isVisible( stateWith( overrides ) ) ).toBe( false );
  } );

  it( "adds media when ADD MORE MEDIA is pressed", async ( ) => {
    const actions = { addMedia: jest.fn( ) };
    render(
      <MatchV2Provider
        state={stateWith( { match: GENUS } )}
        data={NO_MATCH_V2_DATA}
        observation={observation}
        actions={actions}
      >
        <HigherRankPrompt />
      </MatchV2Provider>,
    );
    await userEvent.press( screen.getByTestId( "MatchV2.higherRankPrompt.addMoreMedia" ) );
    expect( actions.addMedia ).toHaveBeenCalledTimes( 1 );
  } );
} );
