import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import oftenMistakenModule from "components/Match/V2/modules/OftenMistaken";
import initI18next from "i18n/initI18next";
import React from "react";
import { logFirebaseEvent } from "sharedHelpers/tracking";

jest.mock( "sharedHelpers/tracking", ( ) => ( {
  logFirebaseEvent: jest.fn( ),
} ) );

jest.mock( "sharedHooks/useCurrentUser", ( ) => ( {
  __esModule: true,
  default: ( ) => ( { id: 7 } ),
} ) );

// TODO(MOB-2079): once #4327 lands, delete this mock and pass
// `data={{ ...NO_MATCH_V2_DATA, similarSpecies }}` to MatchV2Provider in
// showModule instead
let mockSimilarSpecies;
jest.mock( "components/Match/V2/useSimilarSpeciesData", ( ) => ( {
  __esModule: true,
  default: ( ) => ( {
    data: { similarSpecies: mockSimilarSpecies, failed: false },
  } ),
} ) );

const { Component: OftenMistaken, isVisible } = oftenMistakenModule;

const suggestion = ( id, rankLevel ) => ( {
  combined_score: 90,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10 );
const GENUS = suggestion( 2, 20 );

const LOOK_ALIKES = [
  {
    count: 35,
    taxon: {
      id: 11,
      name: "Clintonia borealis",
      preferred_common_name: "Bluebead Lily",
      rank: "species",
      rank_level: 10,
      iconic_taxon_name: "Plantae",
      default_photo: { url: "https://example.com/photos/11/square.jpg" },
    },
  },
  {
    count: 9,
    taxon: {
      id: 12,
      name: "Clintonia uniflora",
      preferred_common_name: "Bride's Bonnet",
      rank: "species",
      rank_level: 10,
      iconic_taxon_name: "Plantae",
    },
  },
];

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

// `similarSpecies` is the Loadable the module reads from the screen's data
const showModule = ( similarSpecies, state = stateWith( { match: SPECIES } ) ) => {
  const actions = { openTaxonDetails: jest.fn( ) };
  mockSimilarSpecies = similarSpecies;
  render(
    <MatchV2Provider state={state} observation={observation} actions={actions}>
      <OftenMistaken />
    </MatchV2Provider>,
  );
  return actions;
};

beforeAll( async ( ) => {
  await initI18next( );
} );

beforeEach( ( ) => {
  jest.mocked( logFirebaseEvent ).mockClear( );
} );

describe( "Often mistaken for", ( ) => {
  describe( "visibility", ( ) => {
    it( "shows for a species match online", ( ) => {
      expect( isVisible( stateWith( { match: SPECIES } ) ) ).toBe( true );
    } );

    it( "does not show offline", ( ) => {
      expect( isVisible( stateWith( { match: SPECIES, isOffline: true } ) ) ).toBe( false );
    } );

    it( "does not show for a higher-rank match", ( ) => {
      expect( isVisible( stateWith( { match: GENUS } ) ) ).toBe( false );
    } );

    it( "does not show without an ID", ( ) => {
      expect( isVisible( stateWith( { } ) ) ).toBe( false );
    } );

    it( "does not show when the person chose the ID", ( ) => {
      expect( isVisible( stateWith( {
        match: SPECIES,
        userSelectedTaxon: { id: 5, name: "Chosen", rank_level: 10 },
      } ) ) ).toBe( false );
    } );
  } );

  it( "shows a card with a count badge for each look-alike", ( ) => {
    showModule( { status: "success", data: LOOK_ALIKES } );
    expect( screen.getByText( "Often mistaken for" ) ).toBeVisible( );
    expect( screen.getByText( "Bluebead Lily" ) ).toBeVisible( );
    expect( screen.getByText( "Bride's Bonnet" ) ).toBeVisible( );
    expect( screen.getByText( "35" ) ).toBeVisible( );
    expect( screen.getByText( "9" ) ).toBeVisible( );
  } );

  it( "opens taxon details for a tapped look-alike", async ( ) => {
    const user = userEvent.setup( );
    const actions = showModule( { status: "success", data: LOOK_ALIKES } );
    await user.press( screen.getByTestId( "MatchV2.oftenMistaken.12" ) );
    expect( actions.openTaxonDetails ).toHaveBeenCalledWith( { taxonId: 12 } );
  } );

  it( "logs which look-alike was tapped, by position, with the screen's params", async ( ) => {
    const user = userEvent.setup( );
    showModule( { status: "success", data: LOOK_ALIKES } );
    await user.press( screen.getByTestId( "MatchV2.oftenMistaken.12" ) );
    expect( logFirebaseEvent ).toHaveBeenCalledTimes( 1 );
    expect( logFirebaseEvent ).toHaveBeenCalledWith( "match_action", {
      action: "open_lookalike",
      position: 2,
      optimisticObservationUuid: "obs-1",
      match_version: "match_v2",
      match_state: "species",
      is_offline: 0,
      signed_in: 1,
      has_media: 1,
      has_location: 1,
      has_date: 1,
    } );
  } );

  it( "doesn't log anything until a look-alike is tapped", ( ) => {
    showModule( { status: "success", data: LOOK_ALIKES } );
    expect( logFirebaseEvent ).not.toHaveBeenCalled( );
  } );

  it( "shows its title while the look-alikes load", ( ) => {
    showModule( { status: "loading" } );
    expect( screen.getByText( "Often mistaken for" ) ).toBeVisible( );
    expect( screen.queryByText( "Bluebead Lily" ) ).toBeNull( );
  } );

  it( "hides itself when the look-alikes don't load", ( ) => {
    showModule( { status: "error" } );
    expect( screen.queryByTestId( "MatchV2.module.oftenMistaken" ) ).toBeNull( );
  } );

  it( "hides itself when there are no look-alikes", ( ) => {
    showModule( { status: "success", data: [] } );
    expect( screen.queryByTestId( "MatchV2.module.oftenMistaken" ) ).toBeNull( );
  } );

  it( "hides itself when nothing is fetched", ( ) => {
    showModule( { status: "idle" } );
    expect( screen.queryByTestId( "MatchV2.module.oftenMistaken" ) ).toBeNull( );
  } );
} );
