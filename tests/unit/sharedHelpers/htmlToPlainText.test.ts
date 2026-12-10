import htmlToPlainText from "sharedHelpers/htmlToPlainText";

describe( "htmlToPlainText", () => {
  it( "keeps the text of inline tags without adding spaces", () => {
    expect( htmlToPlainText(
      "<b>Clintonia andrewsiana</b> is a <i>lily</i>'s relative, see <a href=\"https://example.com\">here</a>.",
    ) ).toBe( "Clintonia andrewsiana is a lily's relative, see here." );
  } );

  it( "separates paragraphs, line breaks and list items with a space", () => {
    expect( htmlToPlainText(
      "<p>One.</p><p>Two<br>three<br/>four</p><ul><li>five</li><li>six</li></ul>",
    ) ).toBe( "One. Two three four five six" );
  } );

  it( "decodes entities", () => {
    expect( htmlToPlainText(
      "Fish &amp; chips &lt;3 &gt; &quot;salad&quot; &eacute;t&eacute; &#39;s",
    ) ).toBe( "Fish & chips <3 > \"salad\" été 's" );
  } );

  it( "decodes an escaped entity only once", () => {
    expect( htmlToPlainText( "Write &amp;lt; for <" ) ).toBe( "Write &lt; for <" );
  } );

  it( "drops the contents of script and style tags", () => {
    expect( htmlToPlainText( "<style>p { color: red; }</style><script>run( );</script>Text" ) )
      .toBe( "Text" );
  } );

  it( "collapses whitespace, including non-breaking spaces, and trims", () => {
    expect( htmlToPlainText( "\n  <p>Red  clintonia\n\tgrows</p>  " ) )
      .toBe( "Red clintonia grows" );
  } );

  it( "returns an empty string when there is no text", () => {
    expect( htmlToPlainText( null ) ).toBe( "" );
    expect( htmlToPlainText( undefined ) ).toBe( "" );
    expect( htmlToPlainText( "" ) ).toBe( "" );
    expect( htmlToPlainText( "<p> </p><br>" ) ).toBe( "" );
  } );
} );
