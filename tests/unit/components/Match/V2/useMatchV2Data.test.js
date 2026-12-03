import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { MATCH_TAXON_FIELDS } from "api/fields";
import useMatchV2Data from "components/Match/V2/useMatchV2Data";
import inatjs from "inaturalistjs";
import React from "react";
import { makeResponse } from "tests/factory";
import { queryClient } from "tests/helpers/render";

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
// A 503 isn't retried, so the query fails at once
const serverDown = ( ) => Object.assign( new Error( "server down" ), { status: 503 } );

const renderData = ( state = {} ) => {
  const wrapper = ( { children } ) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    ( ) => useMatchV2Data( { taxon: { id: TAXON.id }, isOffline: false, ...state } ),
    { wrapper },
  );
};

const settle = ( ) => act( async ( ) => { await Promise.resolve( ); } );

describe( "useMatchV2Data", ( ) => {
  beforeEach( ( ) => {
    queryClient.clear( );
    jest.mocked( inatjs.taxa.fetch ).mockReset( );
    mockCurrentUser = { id: 7 };
  } );

  afterEach( ( ) => {
    onlineManager.setOnline( true );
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
} );
