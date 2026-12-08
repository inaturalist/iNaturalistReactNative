// TODO(MOB-2079): once #4327 lands, move into useMatchV2Data.test.js the
// realm setup, LOOK_ALIKE and the "similarSpecies" block. The rest matches
// that file already
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { SIMILAR_SPECIES_FIELDS } from "api/fields";
import { HUMAN_TAXON_ID } from "appConstants/taxa";
import useSimilarSpeciesData from "components/Match/V2/useSimilarSpeciesData";
import inatjs from "inaturalistjs";
import React from "react";
import { makeResponse } from "tests/factory";
import { queryClient } from "tests/helpers/render";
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

jest.mock( "inaturalistjs" );

jest.mock( "components/LoginSignUp/AuthenticationService", ( ) => ( {
  getJWT: jest.fn( ( ) => Promise.resolve( "test-jwt" ) ),
  isLoggedIn: jest.fn( ( ) => Promise.resolve( true ) ),
} ) );

let mockCurrentUser = { id: 7 };
jest.mock( "sharedHooks/useCurrentUser", ( ) => ( {
  __esModule: true,
  default: ( ) => mockCurrentUser,
} ) );

const TAXON = { id: 1, name: "Danaus plexippus", wikipedia_summary: "The monarch" };
const LOOK_ALIKE = {
  count: 2027,
  taxon: {
    id: 58586,
    ancestor_ids: [48460, 1, 47120, 50881],
    default_photo: {
      attribution: "(c) Someone, some rights reserved (CC BY)",
      id: 2058543,
      license_code: "cc-by",
      url: "https://example.com/photos/2058543/square.jpg",
    },
    iconic_taxon_name: "Insecta",
    name: "Limenitis archippus",
    preferred_common_name: "Viceroy",
    rank: "species",
    rank_level: 10,
  },
};
// A 503 isn't retried, so the query fails at once
const serverDown = ( ) => Object.assign( new Error( "server down" ), { status: 503 } );

const renderData = ( state = {} ) => {
  const wrapper = ( { children } ) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    ( ) => useSimilarSpeciesData( { taxon: { id: TAXON.id }, isOffline: false, ...state } ),
    { wrapper },
  );
};

const settle = ( ) => act( async ( ) => { await Promise.resolve( ); } );

describe( "useSimilarSpeciesData", ( ) => {
  beforeEach( ( ) => {
    queryClient.clear( );
    mockCurrentUser = { id: 7 };
  } );

  describe( "similarSpecies", ( ) => {
    // Often mistaken for only shows for species
    const SPECIES = { kind: "species" };

    beforeEach( ( ) => {
      jest.mocked( inatjs.identifications.similar_species ).mockReset( );
    } );

    it( "fetches look-alikes of the taxon shown, without humans, and the token", async ( ) => {
      inatjs.identifications.similar_species.mockResolvedValue( makeResponse( [LOOK_ALIKE] ) );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( result.current.data.similarSpecies.status ).toBe( "success" ) );
      expect( result.current.data.similarSpecies.data ).toEqual( [LOOK_ALIKE] );
      expect( inatjs.identifications.similar_species ).toHaveBeenCalledWith(
        {
          taxon_id: TAXON.id,
          without_taxon_id: HUMAN_TAXON_ID,
          fields: SIMILAR_SPECIES_FIELDS,
        },
        expect.objectContaining( { api_token: "test-jwt" } ),
      );
    } );

    it( "asks for the app's language when signed out", async ( ) => {
      mockCurrentUser = null;
      inatjs.identifications.similar_species.mockResolvedValue( makeResponse( [LOOK_ALIKE] ) );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( result.current.data.similarSpecies.status ).toBe( "success" ) );
      expect( inatjs.identifications.similar_species ).toHaveBeenCalledWith(
        expect.objectContaining( { locale: expect.any( String ) } ),
        expect.anything( ),
      );
    } );

    it( "saves the look-alike taxa to realm", async ( ) => {
      inatjs.identifications.similar_species.mockResolvedValue( makeResponse( [LOOK_ALIKE] ) );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( result.current.data.similarSpecies.status ).toBe( "success" ) );
      const saved = realm( ).objectForPrimaryKey( "Taxon", LOOK_ALIKE.taxon.id );
      expect( saved.name ).toEqual( "Limenitis archippus" );
      expect( saved.preferred_common_name ).toEqual( "Viceroy" );
      expect( saved.default_photo.url ).toEqual( LOOK_ALIKE.taxon.default_photo.url );
    } );

    it( "is loading until the look-alikes arrive", async ( ) => {
      inatjs.identifications.similar_species.mockReturnValue( new Promise( ( ) => { } ) );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( inatjs.identifications.similar_species ).toHaveBeenCalled( ) );
      expect( result.current.data.similarSpecies.status ).toBe( "loading" );
    } );

    it( "fails, and says so, when the server is down", async ( ) => {
      inatjs.identifications.similar_species.mockRejectedValue( serverDown( ) );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( result.current.data.similarSpecies.status ).toBe( "error" ) );
      expect( result.current.data.failed ).toBe( true );
    } );

    it( "isn't fetched while the screen is offline", async ( ) => {
      const { result } = renderData( { ...SPECIES, isOffline: true } );
      await settle( );
      expect( result.current.data.similarSpecies.status ).toBe( "idle" );
      expect( inatjs.identifications.similar_species ).not.toHaveBeenCalled( );
    } );

    it( "isn't fetched for a match above species", async ( ) => {
      const { result } = renderData( { kind: "higherRank" } );
      await settle( );
      expect( result.current.data.similarSpecies.status ).toBe( "idle" );
      expect( inatjs.identifications.similar_species ).not.toHaveBeenCalled( );
    } );

    it( "isn't fetched when the screen isn't about a taxon", async ( ) => {
      const { result } = renderData( { ...SPECIES, taxon: undefined } );
      await settle( );
      expect( result.current.data.similarSpecies.status ).toBe( "idle" );
      expect( inatjs.identifications.similar_species ).not.toHaveBeenCalled( );
    } );
  } );
} );
