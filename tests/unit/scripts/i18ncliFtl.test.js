import { parse } from "@fluent/syntax";

import {
  numericTags,
  unbalancedTagsError,
  variableNames,
  variantKeys,
} from "../../../scripts/i18ncli/ftl";

const messageValue = ftl => parse( ftl ).body[0].value;

describe( "numericTags", ( ) => {
  it( "returns unique sorted numeric tag indices", ( ) => {
    expect( numericTags( "<1>a</1><0>b</0><0>c</0><2/>" ) ).toEqual( ["0", "1", "2"] );
  } );

  it( "ignores non-numeric tags and markdown", ( ) => {
    expect( numericTags( "**i mean it** <b>bold</b> <br/>" ) ).toEqual( [] );
  } );

  it( "detects a translation missing a source tag", ( ) => {
    const source = numericTags( "<0>No, but this is a member of </0><1></1>" );
    const translation = numericTags( "<0>Nope, it's definitely wrong</0>" );
    expect( translation ).not.toEqual( source );
  } );
} );

describe( "unbalancedTagsError", ( ) => {
  it( "accepts balanced and self-closing tags", ( ) => {
    expect( unbalancedTagsError( "<0>a</0><1></1><2/> foo <1 />" ) ).toBeNull( );
  } );

  it( "accepts nested tags", ( ) => {
    expect( unbalancedTagsError( "<0>a <1>b</1></0>" ) ).toBeNull( );
  } );

  it( "rejects an unclosed tag", ( ) => {
    expect( unbalancedTagsError( "<1>foo" ) ).toBe( "unclosed <1>" );
  } );

  it( "rejects a tag reopened instead of closed", ( ) => {
    expect( unbalancedTagsError( "<0>a</0><1></1><0>?<0>" ) ).toBe( "unclosed <0>" );
  } );

  it( "rejects a closing tag without an opening tag", ( ) => {
    expect( unbalancedTagsError( "foo</1>" ) ).toBe( "unexpected </1>" );
  } );

  it( "rejects crossed tags", ( ) => {
    expect( unbalancedTagsError( "<0><1></0></1>" ) ).toBe( "unexpected </0>" );
  } );
} );

describe( "variableNames", ( ) => {
  it( "returns sorted unique variables from placeables", ( ) => {
    expect( variableNames( messageValue( "a = { $user2 } and { $user1 } and { $user1 }" ) ) )
      .toEqual( ["user1", "user2"] );
  } );

  it( "includes select expression selectors and variants", ( ) => {
    const ftl = "a = { $count ->\n    [one] 1 for { $user }\n   *[other] many\n}";
    expect( variableNames( messageValue( ftl ) ) ).toEqual( ["count", "user"] );
  } );

  it( "includes function arguments", ( ) => {
    expect( variableNames( messageValue( "a = { NUMBER($count) } items" ) ) ).toEqual( ["count"] );
  } );

  it( "returns nothing for plain text", ( ) => {
    expect( variableNames( messageValue( "a = No variables" ) ) ).toEqual( [] );
  } );
} );

describe( "variantKeys", ( ) => {
  it( "returns sorted unique identifier keys of select variants", ( ) => {
    const ftl = "a = { $count ->\n    [one] 1 item\n   *[other] { $count } items\n}";
    expect( variantKeys( messageValue( ftl ) ) ).toEqual( ["one", "other"] );
  } );

  it( "returns translated keys as they are written", ( ) => {
    const ftl = "a = { $count ->\n    [una] 1 cosa\n   *[otras] { $count } cosas\n}";
    expect( variantKeys( messageValue( ftl ) ) ).toEqual( ["otras", "una"] );
  } );

  it( "includes keys of nested selects and skips numeric keys", ( ) => {
    const ftl = "a = { $x ->\n    [0] none\n"
      + "   *[other] { $y ->\n        [few] f\n       *[many] m\n    }\n}";
    expect( variantKeys( messageValue( ftl ) ) ).toEqual( ["few", "many", "other"] );
  } );
} );
