import {
  ALL_MATCH_V2_FIXTURE_OPTIONS,
  matchV2Fixture,
  NAMED_MATCH_V2_FIXTURES,
} from "components/Match/V2/fixtures";

const CONNECTION_FLAGS = {
  online: { isOffline: false, usingOfflineSuggestions: false, serverUnreachable: false },
  offlineResultWhileOnline: {
    isOffline: false,
    usingOfflineSuggestions: true,
    serverUnreachable: true,
  },
  offline: { isOffline: true, usingOfflineSuggestions: true, serverUnreachable: true },
};

const describeOptions = ( {
  kind, connection, missingData, loading,
} ) => [
  kind,
  connection,
  missingData && "missing data",
  loading && "loading",
].filter( Boolean ).join( ", " );

describe( "matchV2Fixture", ( ) => {
  it.each( ALL_MATCH_V2_FIXTURE_OPTIONS.map( options => [describeOptions( options ), options] ) )(
    "builds what it was asked for: %s",
    ( _description, options ) => {
      const { state, observation } = matchV2Fixture( options );
      expect( state ).toMatchObject( {
        kind: options.kind,
        isLoading: options.loading,
        ...CONNECTION_FLAGS[options.connection],
        missing: { location: options.missingData, date: options.missingData },
        hasMissingData: options.missingData,
        startedWithMissingData: options.missingData,
      } );
      expect( observation.location === null ).toBe( options.missingData );
      expect( observation.observedOn === null ).toBe( options.missingData );
      expect( observation.photos.length ).toBeGreaterThan( 0 );
    },
  );

  it( "offers every kind, connection, missing data, and loading", ( ) => {
    const values = key => new Set( ALL_MATCH_V2_FIXTURE_OPTIONS.map( options => options[key] ) );
    expect( values( "kind" ) )
      .toEqual( new Set( ["species", "higherRank", "noId", "userSelected"] ) );
    expect( values( "connection" ) )
      .toEqual( new Set( ["online", "offlineResultWhileOnline", "offline"] ) );
    expect( values( "missingData" ) ).toEqual( new Set( [false, true] ) );
    expect( values( "loading" ) ).toEqual( new Set( [false, true] ) );
  } );

  it( "defaults to online with complete data and a finished answer", ( ) => {
    expect( matchV2Fixture( { kind: "species" } ).state ).toMatchObject( {
      kind: "species",
      isLoading: false,
      ...CONNECTION_FLAGS.online,
      hasMissingData: false,
    } );
  } );

  it( "has no matches yet while the AI is still answering", ( ) => {
    const { state } = matchV2Fixture( { kind: "noId", loading: true } );
    expect( state.otherMatches ).toEqual( [] );
    expect( state.noIdReason ).toBeUndefined( );
  } );

  it.each( ["species", "higherRank", "userSelected"] )(
    "refuses %s while the AI is still answering",
    kind => {
      expect( ( ) => matchV2Fixture( { kind, loading: true } ) ).toThrow( /still answering/ );
    },
  );

  it( "gives each kind a taxon to show, except no ID", ( ) => {
    expect( matchV2Fixture( { kind: "species" } ).state.taxon ).toBeDefined( );
    expect( matchV2Fixture( { kind: "higherRank" } ).state.taxon ).toBeDefined( );
    expect( matchV2Fixture( { kind: "userSelected" } ).state.taxon ).toBeDefined( );
    expect( matchV2Fixture( { kind: "noId" } ).state.taxon ).toBeUndefined( );
  } );
} );

describe( "NAMED_MATCH_V2_FIXTURES", ( ) => {
  it( "have unique names", ( ) => {
    const names = NAMED_MATCH_V2_FIXTURES.map( fixture => fixture.name );
    expect( new Set( names ).size ).toBe( names.length );
  } );

  it.each( NAMED_MATCH_V2_FIXTURES.map( fixture => [fixture.name, fixture.options] ) )(
    "%s builds",
    ( _name, options ) => {
      expect( matchV2Fixture( options ).state.kind ).toBe( options.kind );
    },
  );
} );
