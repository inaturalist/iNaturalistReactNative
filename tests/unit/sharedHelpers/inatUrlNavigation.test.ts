import { StackActions } from "@react-navigation/native";
import { openInatUrl, parseInatUrl } from "sharedHelpers/inatUrlNavigation";

const HOST = "https://www.inaturalist.org";

describe( "parseInatUrl", ( ) => {
  it.each( [
    [`${HOST}/blog/12345`, "12345"],
    [`${HOST}/posts/12345`, "12345"],
    [`${HOST}/posts/12345-some-title`, "12345-some-title"],
    [`${HOST}/blog/12345/edit`, "12345"],
    [`${HOST}/posts/12345/edit`, "12345"],
    [`${HOST}/blog/new`, "new"],
    [`${HOST}/blog/archives/2024/3`, "archives"],
  ] )( "recognizes %s as post %s", ( href, id ) => {
    expect( parseInatUrl( href ) ).toEqual( { type: "post", id } );
  } );

  it.each( [
    `${HOST}/blog`,
    `${HOST}/journal/some-user/12345`,
  ] )( "leaves %s for the browser", href => {
    expect( parseInatUrl( href ) ).toBeNull( );
  } );

  it( "keeps a project journal link as a project", ( ) => {
    expect( parseInatUrl( `${HOST}/projects/city-nature/journal/12345` ) ).toEqual( {
      type: "project",
      id: "city-nature",
    } );
  } );
  
    it( "parses a people login URL as a user target", ( ) => {
    expect( parseInatUrl( "https://www.inaturalist.org/people/example" ) ).toEqual( {
      type: "user",
      id: "example",
    } );
  } );

  it( "parses a numeric people URL as a user target with a numeric id segment", ( ) => {
    expect( parseInatUrl( "https://www.inaturalist.org/people/123" ) ).toEqual( {
      type: "user",
      id: "123",
    } );
  } );

  it( "returns null for a non-iNaturalist host", ( ) => {
    expect( parseInatUrl( "https://example.com/people/example" ) ).toBeNull( );
  } );

  it( "returns null for deeper /people/ member routes", ( ) => {
    expect(
      parseInatUrl( "https://www.inaturalist.org/people/example/followers" ),
    ).toBeNull( );
    expect(
      parseInatUrl( "https://www.inaturalist.org/people/example/following" ),
    ).toBeNull( );
  } );

  it( "returns null for reserved /people/ collection routes", ( ) => {
    expect( parseInatUrl( "https://www.inaturalist.org/people/new" ) ).toBeNull( );
    expect(
      parseInatUrl( "https://www.inaturalist.org/people/leaderboard" ),
    ).toBeNull( );
  } );
} );

describe( "openInatUrl", ( ) => {
  it( "does not handle a people login URL in-app", async ( ) => {
    const dispatch = jest.fn( );
    const navigation = { dispatch } as never;

    const handled = await openInatUrl(
      { type: "user", id: "example" },
      navigation,
    );

    expect( handled ).toBe( false );
    expect( dispatch ).not.toHaveBeenCalled( );
  } );

  it( "pushes UserProfile with userId for a numeric people URL", async ( ) => {
    const dispatch = jest.fn( );
    const navigation = { dispatch } as never;

    const handled = await openInatUrl(
      { type: "user", id: "123" },
      navigation,
    );

    expect( handled ).toBe( true );
    expect( dispatch ).toHaveBeenCalledWith(
      StackActions.push( "UserProfile", { userId: 123 } ),
    );
  } );
  
  it( "pushes PostDetails with the numeric id", async ( ) => {
    const dispatch = jest.fn( );
    const navigation = { dispatch };
    const parsed = parseInatUrl( `${HOST}/blog/12345-some-title` );

    if ( !parsed ) {
      throw new Error( "expected a post link" );
    }

    await expect( openInatUrl( parsed, navigation ) ).resolves.toBe( true );
    expect( dispatch ).toHaveBeenCalledWith(
      StackActions.push( "PostDetails", { id: 12345 } ),
    );
  } );

  it( "does not navigate when the post segment is not numeric", async ( ) => {
    const dispatch = jest.fn( );
    const navigation = { dispatch };
    const parsed = parseInatUrl( `${HOST}/blog/new` );

    if ( !parsed ) {
      throw new Error( "expected a post link" );
    }

    await expect( openInatUrl( parsed, navigation ) ).resolves.toBe( false );
    expect( dispatch ).not.toHaveBeenCalled( );
  } );
} );
