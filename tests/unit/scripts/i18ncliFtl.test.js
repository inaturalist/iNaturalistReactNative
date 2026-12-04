import { numericTags, unbalancedTagsError } from "../../../scripts/i18ncli/ftl";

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
