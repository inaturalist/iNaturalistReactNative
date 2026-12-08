import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  render, screen, userEvent, waitFor,
} from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import oftenMistakenModule from "components/Match/V2/modules/OftenMistaken";
import initI18next from "i18n/initI18next";
import inatjs from "inaturalistjs";
import React from "react";
import setupUniqueRealm from "tests/helpers/uniqueRealm";

// UNIQUE REALM SETUP
const mockRealmIdentifier = __filename;
const { mockRealmModelsIndex, uniqueRealmBeforeAll, uniqueRealmAfterAll } = setupUniqueRealm(
  mockRealmIdentifier,
);
jest.mock( "realmModels/index", ( ) => mockRealmModelsIndex );
jest.mock( "providers/contexts", ( ) => {
  const originalModule = jest.requireActual( "providers/contexts" );
  return {
    __esModule: true,
    ...originalModule,
    RealmContext: {
      ...originalModule.RealmContext,
      useRealm: ( ) => global.mockRealms[mockRealmIdentifier],
    },
  };
} );
beforeAll( uniqueRealmBeforeAll );
afterAll( uniqueRealmAfterAll );
// /UNIQUE REALM SETUP

const realm = ( ) => global.mockRealms[mockRealmIdentifier];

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
      ancestor_ids: [48460, 47126],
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
      ancestor_ids: [48460, 47126],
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

const showModule = ( state = stateWith( { match: SPECIES } ) ) => {
  const actions = { openTaxonDetails: jest.fn( ) };
  const queryClient = new QueryClient( {
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  } );
  render(
    <QueryClientProvider client={queryClient}>
      <MatchV2Provider state={state} observation={observation} actions={actions}>
        <OftenMistaken />
      </MatchV2Provider>
    </QueryClientProvider>,
  );
  return actions;
};

beforeAll( async ( ) => {
  await initI18next( );
} );

beforeEach( ( ) => {
  inatjs.identifications.similar_species.mockReset( );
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

  it( "asks for look-alikes of the matched taxon, without humans", async ( ) => {
    inatjs.identifications.similar_species.mockResolvedValue( { results: LOOK_ALIKES } );
    showModule( );
    expect( await screen.findByText( "Often mistaken for" ) ).toBeVisible( );
    expect( inatjs.identifications.similar_species ).toHaveBeenCalledWith(
      expect.objectContaining( { taxon_id: 1, without_taxon_id: 43584 } ),
      expect.anything( ),
    );
  } );

  it( "shows a card with a count badge for each look-alike", async ( ) => {
    inatjs.identifications.similar_species.mockResolvedValue( { results: LOOK_ALIKES } );
    showModule( );
    expect( await screen.findByText( "Bluebead Lily" ) ).toBeVisible( );
    expect( screen.getByText( "Bride's Bonnet" ) ).toBeVisible( );
    expect( screen.getByText( "35" ) ).toBeVisible( );
    expect( screen.getByText( "9" ) ).toBeVisible( );
  } );

  it( "saves the look-alike taxa to realm", async ( ) => {
    inatjs.identifications.similar_species.mockResolvedValue( { results: LOOK_ALIKES } );
    showModule( );
    await screen.findByText( "Bluebead Lily" );
    const saved = realm( ).objectForPrimaryKey( "Taxon", 11 );
    expect( saved.name ).toEqual( "Clintonia borealis" );
    expect( saved.preferred_common_name ).toEqual( "Bluebead Lily" );
    expect( saved.default_photo.url ).toEqual( "https://example.com/photos/11/square.jpg" );
    expect( realm( ).objectForPrimaryKey( "Taxon", 12 ).name ).toEqual( "Clintonia uniflora" );
  } );

  it( "opens taxon details for a tapped look-alike", async ( ) => {
    inatjs.identifications.similar_species.mockResolvedValue( { results: LOOK_ALIKES } );
    const user = userEvent.setup( );
    const actions = showModule( );
    await user.press( await screen.findByTestId( "MatchV2.oftenMistaken.12" ) );
    expect( actions.openTaxonDetails ).toHaveBeenCalledWith( { taxonId: 12 } );
  } );

  it( "hides itself when there are no look-alikes", async ( ) => {
    inatjs.identifications.similar_species.mockResolvedValue( { results: [] } );
    showModule( );
    await waitFor( ( ) => {
      expect( inatjs.identifications.similar_species ).toHaveBeenCalled( );
    } );
    await waitFor( ( ) => {
      expect( screen.queryByTestId( "MatchV2.module.oftenMistaken" ) ).toBeNull( );
    } );
  } );
} );
