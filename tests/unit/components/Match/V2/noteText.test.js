import { noteText, topIdTip } from "components/Match/V2/noteText";

describe( "noteText", ( ) => {
  it( "drops HTML tags", ( ) => {
    expect( noteText( "<b>Female</b> with<br>no scent gland" ) )
      .toBe( "Female with no scent gland" );
  } );

  it( "keeps a Markdown link's text without its address", ( ) => {
    expect( noteText( "See [this guide](https://example.com/guide) first" ) )
      .toBe( "See this guide first" );
  } );

  it( "drops bare web addresses", ( ) => {
    expect( noteText( "As per the forum:\n\nhttps://forum.example.org/t/monarchs/11\n\nCheck the veins." ) )
      .toBe( "As per the forum: Check the veins." );
  } );

  it( "drops Markdown's own characters", ( ) => {
    expect( noteText( "**Female**, with *no* scent gland\n\n- two rows of spots" ) )
      .toBe( "Female, with no scent gland two rows of spots" );
  } );

  it( "drops an image", ( ) => {
    expect( noteText( "Compare ![hindwing](https://example.com/a.jpg) closely" ) )
      .toBe( "Compare closely" );
  } );

  it( "shows characters HTML would escape as written", ( ) => {
    expect( noteText( "Spots & veins: forewing < 5 cm, \"usually\"" ) )
      .toBe( "Spots & veins: forewing < 5 cm, \"usually\"" );
  } );

  it( "keeps a mention as text", ( ) => {
    expect( noteText( "As @comradejon says, check the veins" ) )
      .toBe( "As @comradejon says, check the veins" );
  } );

  it( "is empty without a body", ( ) => {
    expect( noteText( null ) ).toBe( "" );
  } );

  it( "joins lines into one paragraph", ( ) => {
    expect( noteText( "Broad leaves.\n\nHairy margins." ) )
      .toBe( "Broad leaves. Hairy margins." );
  } );
} );

describe( "topIdTip", ( ) => {
  it( "is the top note, as plain text", ( ) => {
    expect( topIdTip( [
      { id: 2, identification: { body: "**Check** the hindwing.", user: { login: "b" } } },
      { id: 3, identification: { body: "Hairy margins.", user: { login: "c" } } },
    ] ) ).toEqual( expect.objectContaining( { text: "Check the hindwing.", login: "b" } ) );
  } );

  it( "skips notes with nothing to read", ( ) => {
    expect( topIdTip( [
      { id: 1, identification: { body: null, user: { login: "a" } } },
      { id: 2, identification: { body: "https://forum.example.org/t/1", user: { login: "b" } } },
      { id: 3, identification: { body: "Check the hindwing.", user: { login: "c" } } },
    ] ) ).toEqual( expect.objectContaining( { text: "Check the hindwing.", login: "c" } ) );
  } );

  it( "cuts a very long note short", ( ) => {
    const body = "Check the hindwing. ".repeat( 500 );
    expect( topIdTip( [{ id: 1, identification: { body } }] ).text.length )
      .toBeLessThanOrEqual( 300 );
  } );

  it( "is null when there's no note, or nothing in it to read", ( ) => {
    expect( topIdTip( [] ) ).toBeNull( );
    expect( topIdTip( [{ id: 1, identification: { body: null } }] ) ).toBeNull( );
  } );
} );
