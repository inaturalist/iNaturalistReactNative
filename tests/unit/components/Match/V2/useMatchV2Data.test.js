import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { MATCH_TAXON_FIELDS, SIMILAR_SPECIES_FIELDS } from "api/fields";
import useMatchV2Data from "components/Match/V2/useMatchV2Data";
import i18n from "i18next";
import inatjs from "inaturalistjs";
import React from "react";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import { makeResponse } from "tests/factory";
import { queryClient } from "tests/helpers/render";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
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

const EXEMPLAR_IDENTIFICATION = {
  id: 11,
  identification: { body: "Check the hindwing.", user: { login: "a" } },
};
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
// The API lists every month, with zero for an empty one
const HISTOGRAM = {
  results: {
    month_of_year: {
      1: 10, 2: 9, 3: 16, 4: 26, 5: 24, 6: 37, 7: 97, 8: 132, 9: 106, 10: 67, 11: 30, 12: 0,
    },
  },
};
// A 503 isn't retried, so the query fails at once
const serverDown = ( ) => Object.assign( new Error( "server down" ), { status: 503 } );

const renderData = ( state = {} ) => {
  const wrapper = ( { children } ) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    overrides => useMatchV2Data( {
      kind: "species",
      taxon: { id: TAXON.id },
      otherMatches: [],
      isOffline: false,
      ...overrides,
    } ),
    { wrapper, initialProps: state },
  );
};

const settle = ( ) => act( async ( ) => { await Promise.resolve( ); } );

describe( "useMatchV2Data", ( ) => {
  beforeEach( ( ) => {
    queryClient.clear( );
    jest.mocked( inatjs.taxa.fetch ).mockReset( );
    jest.mocked( inatjs.identifications.similar_species ).mockReset( );
    jest.mocked( inatjs.observations.histogram ).mockReset( );
    // Species states also look up whether the person has observed the taxon
    jest.mocked( inatjs.users.taxaObserved ).mockReset( ).mockResolvedValue( makeResponse( [] ) );
    jest.mocked( inatjs.exemplar_identifications.search ).mockReset( );
    inatjs.exemplar_identifications.search.mockResolvedValue(
      makeResponse( [EXEMPLAR_IDENTIFICATION] ),
    );
    mockCurrentUser = { id: 7 };
    setStoreStateFeatureFlags( { [FeatureFlag.MatchCommunityNotesEnabled]: true } );
  } );

  afterEach( ( ) => {
    onlineManager.setOnline( true );
    setStoreStateFeatureFlags( {} );
    jest.restoreAllMocks( );
  } );

  describe( "taxon", ( ) => {
    it( "fetches the taxon shown with Match's fields and the token", async ( ) => {
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [TAXON] ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.taxon.data ).toEqual( expect.objectContaining( TAXON ) );
      expect( inatjs.taxa.fetch ).toHaveBeenCalledWith(
        TAXON.id,
        { fields: MATCH_TAXON_FIELDS },
        expect.objectContaining( { api_token: "test-jwt" } ),
      );
    } );

    it( "asks for the app's language when signed out", async ( ) => {
      mockCurrentUser = null;
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [TAXON] ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( inatjs.taxa.fetch ).toHaveBeenCalledWith(
        TAXON.id,
        expect.objectContaining( { locale: expect.any( String ) } ),
        expect.anything( ),
      );
    } );

    it( "is loading until the taxon arrives", async ( ) => {
      inatjs.taxa.fetch.mockReturnValue( new Promise( ( ) => { } ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( inatjs.taxa.fetch ).toHaveBeenCalled( ) );
      expect( result.current.data.taxon.status ).toBe( "loading" );
    } );

    it( "saves the taxon to realm", async ( ) => {
      const taxon = {
        ...TAXON,
        ancestor_ids: [48460, 1, 47120],
        rank: "species",
        rank_level: 10,
      };
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [taxon] ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( realm( ).objectForPrimaryKey( "Taxon", TAXON.id ).name ).toEqual( TAXON.name );
    } );

    it( "is null when the API has no such taxon", async ( ) => {
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [] ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.taxon.data ).toBeNull( );
    } );

    it( "isn't fetched while the screen is offline", async ( ) => {
      const { result } = renderData( { isOffline: true } );
      await settle( );
      expect( result.current.data.taxon.status ).toBe( "idle" );
      expect( inatjs.taxa.fetch ).not.toHaveBeenCalled( );
    } );

    it( "isn't fetched when the screen isn't about a taxon", async ( ) => {
      const { result } = renderData( { taxon: undefined } );
      await settle( );
      expect( result.current.data.taxon.status ).toBe( "idle" );
      expect( inatjs.taxa.fetch ).not.toHaveBeenCalled( );
    } );
  } );

  describe( "exemplarIdentifications", ( ) => {
    beforeEach( ( ) => {
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [TAXON] ) );
    } );

    it( "fetches them for the species shown with the token", async ( ) => {
      const { result } = renderData( );
      await waitFor( ( ) => expect(
        result.current.data.exemplarIdentifications.status,
      ).toBe( "success" ) );
      expect( result.current.data.exemplarIdentifications.data )
        .toEqual( [EXEMPLAR_IDENTIFICATION] );
      expect( inatjs.exemplar_identifications.search ).toHaveBeenCalledWith(
        expect.objectContaining( { taxon_id: TAXON.id } ),
        expect.objectContaining( { api_token: "test-jwt" } ),
      );
    } );

    it.each( ["higherRank", "userSelected"] )( "isn't fetched for %s", async kind => {
      const { result } = renderData( { kind } );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.exemplarIdentifications.status ).toBe( "idle" );
      expect( inatjs.exemplar_identifications.search ).not.toHaveBeenCalled( );
    } );

    it( "isn't fetched while the screen is offline", async ( ) => {
      const { result } = renderData( { isOffline: true } );
      await settle( );
      expect( result.current.data.exemplarIdentifications.status ).toBe( "idle" );
      expect( inatjs.exemplar_identifications.search ).not.toHaveBeenCalled( );
    } );

    it( "isn't fetched with the Community notes flag off", async ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchCommunityNotesEnabled]: false } );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.exemplarIdentifications.status ).toBe( "idle" );
      expect( inatjs.exemplar_identifications.search ).not.toHaveBeenCalled( );
      expect( result.current.data.failed ).toBe( false );
    } );

    it( "is fetched for a regional English", async ( ) => {
      jest.replaceProperty( i18n, "language", "en-GB" );
      const { result } = renderData( );
      await waitFor( ( ) => expect(
        result.current.data.exemplarIdentifications.status,
      ).toBe( "success" ) );
    } );

    it( "isn't fetched when the app's language isn't English", async ( ) => {
      jest.replaceProperty( i18n, "language", "fr" );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.exemplarIdentifications.status ).toBe( "idle" );
      expect( inatjs.exemplar_identifications.search ).not.toHaveBeenCalled( );
    } );

    it( "is fetched outside English with the non-English flag on too", async ( ) => {
      jest.replaceProperty( i18n, "language", "fr" );
      setStoreStateFeatureFlags( {
        [FeatureFlag.MatchCommunityNotesEnabled]: true,
        [FeatureFlag.MatchCommunityNotesNonEnglishEnabled]: true,
      } );
      const { result } = renderData( );
      await waitFor( ( ) => expect(
        result.current.data.exemplarIdentifications.status,
      ).toBe( "success" ) );
    } );

    it( "isn't fetched with only the non-English flag on", async ( ) => {
      setStoreStateFeatureFlags( {
        [FeatureFlag.MatchCommunityNotesEnabled]: false,
        [FeatureFlag.MatchCommunityNotesNonEnglishEnabled]: true,
      } );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.exemplarIdentifications.status ).toBe( "idle" );
      expect( inatjs.exemplar_identifications.search ).not.toHaveBeenCalled( );
    } );

    it( "marks the data failed when they don't load", async ( ) => {
      inatjs.exemplar_identifications.search.mockRejectedValue( serverDown( ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect(
        result.current.data.exemplarIdentifications.status,
      ).toBe( "error" ) );
      expect( result.current.data.failed ).toBe( true );
    } );

    it( "is refetched on retry", async ( ) => {
      const { result } = renderData( );
      await waitFor( ( ) => expect(
        result.current.data.exemplarIdentifications.status,
      ).toBe( "success" ) );
      act( ( ) => { result.current.refetch( ); } );
      await waitFor( ( ) => (
        expect( inatjs.exemplar_identifications.search ).toHaveBeenCalledTimes( 2 )
      ) );
    } );
  } );

  describe( "idTips", ( ) => {
    const otherMatches = [21, 22, 23, 24, 25, 26]
      .map( id => ( { taxon: { id, rank_level: 10 } } ) );
    const askedAbout = ( ) => inatjs.exemplar_identifications.search.mock.calls
      .map( ( [params] ) => params.taxon_id )
      .filter( id => id !== TAXON.id );

    beforeEach( ( ) => {
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [TAXON] ) );
    } );

    it( "fetches only the tips asked for, and keeps them as more are", async ( ) => {
      const { result } = renderData( { otherMatches } );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( askedAbout( ) ).toEqual( [] );
      expect( result.current.data.idTips[21] ).toEqual( { status: "idle" } );

      act( ( ) => { result.current.requestIdTips( [21, 22] ); } );
      await waitFor( ( ) => expect( result.current.data.idTips[22].status ).toBe( "success" ) );
      expect( result.current.data.idTips[21].data )
        .toEqual( expect.objectContaining( { text: "Check the hindwing.", login: "a" } ) );
      expect( result.current.data.idTips[23] ).toEqual( { status: "idle" } );

      act( ( ) => { result.current.requestIdTips( [22, 23] ); } );
      await waitFor( ( ) => expect( result.current.data.idTips[23].status ).toBe( "success" ) );
      expect( result.current.data.idTips[21].status ).toBe( "success" );
      expect( askedAbout( ) ).toEqual( [21, 22, 23] );
    } );

    it( "says when a species has no tip", async ( ) => {
      inatjs.exemplar_identifications.search.mockResolvedValue( makeResponse( [] ) );
      const { result } = renderData( { otherMatches } );
      act( ( ) => { result.current.requestIdTips( [21] ); } );
      await waitFor( ( ) => (
        expect( result.current.data.idTips[21] ).toEqual( { status: "success", data: null } )
      ) );
    } );

    it( "leaves out a genus, whose notes can be about one species in it", async ( ) => {
      const { result } = renderData( {
        otherMatches: [{ taxon: { id: 20, rank_level: 20 } }, ...otherMatches.slice( 0, 2 )],
      } );
      act( ( ) => { result.current.requestIdTips( [20, 21, 22] ); } );
      await waitFor( ( ) => expect( result.current.data.idTips[22].status ).toBe( "success" ) );
      expect( result.current.data.idTips[20] ).toBeUndefined( );
      expect( askedAbout( ) ).toEqual( [21, 22] );
    } );

    it( "isn't fetched while the screen is offline", async ( ) => {
      const { result } = renderData( { otherMatches, isOffline: true } );
      act( ( ) => { result.current.requestIdTips( [21, 22] ); } );
      await settle( );
      expect( askedAbout( ) ).toEqual( [] );
    } );

    it( "isn't fetched with the Community notes flag off", async ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchCommunityNotesEnabled]: false } );
      const { result } = renderData( { otherMatches } );
      act( ( ) => { result.current.requestIdTips( [21, 22] ); } );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( askedAbout( ) ).toEqual( [] );
    } );

    it( "isn't fetched when the app's language isn't English", async ( ) => {
      jest.replaceProperty( i18n, "language", "fr" );
      const { result } = renderData( { otherMatches } );
      act( ( ) => { result.current.requestIdTips( [21, 22] ); } );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( askedAbout( ) ).toEqual( [] );
    } );

    it( "shares its notes with Community notes when that match is chosen", async ( ) => {
      const { result, rerender } = renderData( { otherMatches: otherMatches.slice( 0, 2 ) } );
      act( ( ) => { result.current.requestIdTips( [21, 22] ); } );
      await waitFor( ( ) => expect( result.current.data.idTips[21].status ).toBe( "success" ) );
      await waitFor( ( ) => expect( result.current.data.idTips[22].status ).toBe( "success" ) );

      rerender( { taxon: { id: 21 }, otherMatches: [{ taxon: { id: TAXON.id } }] } );
      await waitFor( ( ) => expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 ) );
      expect( result.current.data.exemplarIdentifications )
        .toEqual( { status: "success", data: [EXEMPLAR_IDENTIFICATION] } );
      expect( askedAbout( ) ).toEqual( [21, 22] );
    } );

    it( "shows the last match's tip without asking again once another is chosen", async ( ) => {
      const { result, rerender } = renderData( { otherMatches: [{ taxon: { id: 21 } }] } );
      await waitFor( ( ) => (
        expect( result.current.data.exemplarIdentifications.status ).toBe( "success" )
      ) );

      rerender( {
        taxon: { id: 21 },
        otherMatches: [{ taxon: { id: TAXON.id, rank_level: 10 } }],
      } );
      expect( result.current.data.idTips[TAXON.id] ).toEqual( {
        status: "success",
        data: expect.objectContaining( { text: "Check the hindwing." } ),
      } );
    } );

    it( "retries a failing tip only once", async ( ) => {
      inatjs.exemplar_identifications.search.mockImplementation( async params => {
        if ( params.taxon_id === 22 ) throw new TypeError( "Network request failed" );
        return makeResponse( [EXEMPLAR_IDENTIFICATION] );
      } );
      const { result } = renderData( { otherMatches } );
      act( ( ) => { result.current.requestIdTips( [22] ); } );
      await waitFor(
        ( ) => expect( result.current.data.idTips[22].status ).toBe( "error" ),
        { timeout: 3000 },
      );
      expect( askedAbout( ) ).toEqual( [22, 22] );
    } );

    it( "counts a failed tip as an error only for its card, until retry", async ( ) => {
      let isDown = true;
      inatjs.exemplar_identifications.search.mockImplementation( async params => {
        if ( params.taxon_id === 22 && isDown ) throw serverDown( );
        return makeResponse( [EXEMPLAR_IDENTIFICATION] );
      } );
      const { result } = renderData( { otherMatches } );
      act( ( ) => { result.current.requestIdTips( [21, 22] ); } );
      await waitFor( ( ) => expect( result.current.data.idTips[21].status ).toBe( "success" ) );
      await waitFor( ( ) => expect( askedAbout( ) ).toEqual( [21, 22] ) );
      await waitFor( ( ) => expect( result.current.data.idTips[22].status ).toBe( "error" ) );
      expect( result.current.data.failed ).toBe( false );

      isDown = false;
      act( ( ) => { result.current.refetch( ); } );
      await waitFor( ( ) => expect( result.current.data.idTips[22].status ).toBe( "success" ) );
      expect( askedAbout( ) ).toEqual( [21, 22, 21, 22] );
    } );
  } );

  describe( "failed", ( ) => {
    it( "is false while everything loads", async ( ) => {
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [TAXON] ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.failed ).toBe( false );
    } );

    it( "is true when a query fails", async ( ) => {
      inatjs.taxa.fetch.mockRejectedValue( serverDown( ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "error" ) );
      expect( result.current.data.failed ).toBe( true );
    } );
  } );

  describe( "refetch", ( ) => {
    it( "loads what failed", async ( ) => {
      inatjs.taxa.fetch
        .mockRejectedValueOnce( serverDown( ) )
        .mockResolvedValueOnce( makeResponse( [TAXON] ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.failed ).toBe( true ) );
      act( ( ) => { result.current.refetch( ); } );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      expect( result.current.data.failed ).toBe( false );
    } );

    it( "reloads what already loaded", async ( ) => {
      inatjs.taxa.fetch.mockResolvedValue( makeResponse( [TAXON] ) );
      const { result } = renderData( );
      await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
      act( ( ) => { result.current.refetch( ); } );
      await waitFor( ( ) => expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 2 ) );
    } );

    it( "reloads the look-alikes too", async ( ) => {
      inatjs.identifications.similar_species.mockResolvedValue( makeResponse( [LOOK_ALIKE] ) );
      const { result } = renderData( { kind: "species" } );
      await waitFor( ( ) => expect( result.current.data.similarSpecies.status ).toBe( "success" ) );
      act( ( ) => { result.current.refetch( ); } );
      await waitFor( ( ) => {
        expect( inatjs.identifications.similar_species ).toHaveBeenCalledTimes( 2 );
      } );
    } );

    it( "reloads the monthly counts too", async ( ) => {
      inatjs.observations.histogram.mockResolvedValue( HISTOGRAM );
      const { result } = renderData( { kind: "species" } );
      await waitFor( ( ) => expect( result.current.data.monthCounts.status ).toBe( "success" ) );
      act( ( ) => { result.current.refetch( ); } );
      await waitFor( ( ) => {
        expect( inatjs.observations.histogram ).toHaveBeenCalledTimes( 2 );
      } );
    } );

    it( "does nothing while the screen is offline", async ( ) => {
      const { result } = renderData( { isOffline: true } );
      act( ( ) => { result.current.refetch( ); } );
      await settle( );
      expect( inatjs.taxa.fetch ).not.toHaveBeenCalled( );
    } );
  } );

  it( "fails, and doesn't load later on its own, when the connection has dropped", async ( ) => {
    act( ( ) => { onlineManager.setOnline( false ); } );
    inatjs.taxa.fetch.mockRejectedValue( serverDown( ) );
    const { result } = renderData( );
    await waitFor( ( ) => expect( result.current.data.failed ).toBe( true ) );
    act( ( ) => { onlineManager.setOnline( true ); } );
    await settle( );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 1 );
  } );

  it( "doesn't refetch on its own when the connection comes back", async ( ) => {
    inatjs.taxa.fetch.mockResolvedValue( makeResponse( [TAXON] ) );
    const { result } = renderData( );
    await waitFor( ( ) => expect( result.current.data.taxon.status ).toBe( "success" ) );
    act( ( ) => { onlineManager.setOnline( false ); } );
    act( ( ) => { onlineManager.setOnline( true ); } );
    await settle( );
    expect( inatjs.taxa.fetch ).toHaveBeenCalledTimes( 1 );
  } );

  describe( "similarSpecies", ( ) => {
    // Often mistaken for only shows for species
    const SPECIES = { kind: "species" };

    it( "fetches look-alikes of the taxon shown with the token", async ( ) => {
      inatjs.identifications.similar_species.mockResolvedValue( makeResponse( [LOOK_ALIKE] ) );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( result.current.data.similarSpecies.status ).toBe( "success" ) );
      expect( result.current.data.similarSpecies.data ).toEqual( [LOOK_ALIKE] );
      expect( inatjs.identifications.similar_species ).toHaveBeenCalledWith(
        {
          taxon_id: TAXON.id,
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

  describe( "monthCounts", ( ) => {
    it( "fetches the taxon's verifiable observations by month with the token", async ( ) => {
      inatjs.observations.histogram.mockResolvedValue( HISTOGRAM );
      const { result } = renderData( { kind: "species" } );
      await waitFor( ( ) => expect( result.current.data.monthCounts.status ).toBe( "success" ) );
      expect( result.current.data.monthCounts.data )
        .toEqual( [10, 9, 16, 26, 24, 37, 97, 132, 106, 67, 30, 0] );
      expect( inatjs.observations.histogram ).toHaveBeenCalledWith(
        { taxon_id: TAXON.id, verifiable: true, interval: "month_of_year" },
        expect.objectContaining( { api_token: "test-jwt" } ),
      );
    } );

    it( "is fetched for a match above species", async ( ) => {
      inatjs.observations.histogram.mockResolvedValue( HISTOGRAM );
      const { result } = renderData( { kind: "higherRank" } );
      await waitFor( ( ) => expect( result.current.data.monthCounts.status ).toBe( "success" ) );
    } );

    it( "fails, and says so, when the server is down", async ( ) => {
      inatjs.observations.histogram.mockRejectedValue( serverDown( ) );
      const { result } = renderData( { kind: "species" } );
      await waitFor( ( ) => expect( result.current.data.monthCounts.status ).toBe( "error" ) );
      expect( result.current.data.failed ).toBe( true );
    } );

    it.each( [
      ["the match is human", { kind: "species", isHuman: true }],
      ["the person chose the ID", { kind: "userSelected" }],
    ] )( "isn't fetched when %s", async ( _label, state ) => {
      const { result } = renderData( state );
      await settle( );
      expect( result.current.data.monthCounts.status ).toBe( "idle" );
      expect( inatjs.observations.histogram ).not.toHaveBeenCalled( );
    } );
  } );

  describe( "hasUserObservedTaxon", ( ) => {
    // The New chip only shows for species
    const SPECIES = { kind: "species" };
    const OBSERVED = makeResponse( [{ count: 3, taxon: { id: TAXON.id } }] );
    const hasUserObservedTaxon = result => result.current.data.hasUserObservedTaxon;

    it( "asks whether the person has observed the taxon, with the token", async ( ) => {
      inatjs.users.taxaObserved.mockResolvedValue( OBSERVED );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( hasUserObservedTaxon( result ).status ).toBe( "success" ) );
      expect( inatjs.users.taxaObserved ).toHaveBeenCalledWith(
        expect.objectContaining( {
          id: 7, taxon_id: TAXON.id, per_page: 1, ttl: -1,
        } ),
        expect.objectContaining( { api_token: "test-jwt" } ),
      );
    } );

    it.each( [
      ["true when they have", OBSERVED, true],
      ["false when they haven't", makeResponse( [] ), false],
    ] )( "is %s", async ( _description, response, expected ) => {
      inatjs.users.taxaObserved.mockResolvedValue( response );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( hasUserObservedTaxon( result ).status ).toBe( "success" ) );
      expect( hasUserObservedTaxon( result ).data ).toBe( expected );
    } );

    it( "fails, and says so, when the server is down", async ( ) => {
      inatjs.users.taxaObserved.mockRejectedValue( serverDown( ) );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( hasUserObservedTaxon( result ).status ).toBe( "error" ) );
      expect( result.current.data.failed ).toBe( true );
    } );

    it( "reloads on retry", async ( ) => {
      inatjs.users.taxaObserved.mockResolvedValue( OBSERVED );
      const { result } = renderData( SPECIES );
      await waitFor( ( ) => expect( hasUserObservedTaxon( result ).status ).toBe( "success" ) );
      act( ( ) => { result.current.refetch( ); } );
      await waitFor( ( ) => expect( inatjs.users.taxaObserved ).toHaveBeenCalledTimes( 2 ) );
    } );

    it.each( [
      ["signed out", { }, ( ) => { mockCurrentUser = null; }],
      ["offline", { isOffline: true }],
      ["for a match above species", { kind: "higherRank" }],
      ["for a human", { isHuman: true }],
    ] )( "isn't fetched %s", async ( _description, overrides, arrange = ( ) => { } ) => {
      arrange( );
      const { result } = renderData( { ...SPECIES, ...overrides } );
      await settle( );
      expect( hasUserObservedTaxon( result ).status ).toBe( "idle" );
      expect( inatjs.users.taxaObserved ).not.toHaveBeenCalled( );
    } );
  } );
} );
