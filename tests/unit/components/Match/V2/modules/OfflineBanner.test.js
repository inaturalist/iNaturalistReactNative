import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import offlineBannerModule from "components/Match/V2/modules/OfflineBanner";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const SPECIES = {
  combined_score: 95,
  taxon: { id: 1, name: "Taxon 1", rank_level: 10 },
};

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
  match: SPECIES,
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

const UNREACHABLE_DATA = { ...NO_MATCH_V2_DATA, unreachable: true };
const SERVER_ERROR_DATA = {
  ...NO_MATCH_V2_DATA,
  taxon: { status: "error" },
};

const { isVisible, Component: OfflineBanner } = offlineBannerModule;

const BANNER_TEXT = "You’re offline. Photos and species details will load when you’re back "
  + "online. Tap to try again.";

const showBanner = ( state, retry = jest.fn( ) ) => {
  render(
    <MatchV2Provider
      state={state}
      data={NO_MATCH_V2_DATA}
      observation={observation}
      actions={{ retry }}
    >
      <OfflineBanner />
    </MatchV2Provider>,
  );
  return retry;
};

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "OfflineBanner visibility", ( ) => {
  it.each( [
    ["the phone was offline", { isOffline: true }, NO_MATCH_V2_DATA],
    ["the AI couldn't reach the server", { serverUnreachable: true }, NO_MATCH_V2_DATA],
    ["module data couldn't reach the server", { }, UNREACHABLE_DATA],
    ["a retry is running", { isRetrying: true }, NO_MATCH_V2_DATA],
    ["offline in no ID", { match: undefined, isOffline: true }, NO_MATCH_V2_DATA],
    ["offline with a chosen ID", { userSelectedTaxon: SPECIES.taxon, isOffline: true },
      NO_MATCH_V2_DATA],
  ] )( "shows when %s", ( _description, overrides, data ) => {
    expect( isVisible( stateWith( overrides ), data ) ).toBe( true );
  } );

  it.each( [
    ["everything loaded", NO_MATCH_V2_DATA],
    // The banner says the phone is offline, which would be wrong here
    ["the server answered with an error", SERVER_ERROR_DATA],
  ] )( "is hidden when %s", ( _description, data ) => {
    expect( isVisible( stateWith( { } ), data ) ).toBe( false );
  } );
} );

describe( "OfflineBanner", ( ) => {
  it( "says the phone is offline and that tapping tries again", ( ) => {
    showBanner( stateWith( { isOffline: true } ) );
    expect( screen.getByText( BANNER_TEXT ) ).toBeVisible( );
  } );

  it( "retries when tapped", async ( ) => {
    const retry = showBanner( stateWith( { isOffline: true } ) );
    await userEvent.setup( ).press( screen.getByRole( "button" ) );
    expect( retry ).toHaveBeenCalledTimes( 1 );
  } );

  it( "can't be tapped while a retry runs", async ( ) => {
    const retry = showBanner( stateWith( { isOffline: true, isRetrying: true } ) );
    const banner = screen.getByRole( "button" );
    expect( banner ).toBeDisabled( );
    await userEvent.setup( ).press( banner );
    expect( retry ).not.toHaveBeenCalled( );
  } );
} );
