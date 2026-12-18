import { render, screen } from "@testing-library/react-native";
import Chip from "components/SharedComponents/Chip";
import glyphmap from "components/SharedComponents/INatIcon/glyphmap.json";
import React from "react";

const warningGlyph = String.fromCodePoint( glyphmap["triangle-exclamation"] );

describe( "Chip", ( ) => {
  it( "is read as one element, named by its text", ( ) => {
    render( <Chip variant="warning" icon="triangle-exclamation" text="MISSING DATA" /> );
    expect( screen.getByLabelText( "MISSING DATA" ) ).toHaveProp( "accessible", true );
  } );

  it( "shows its text", ( ) => {
    render( <Chip variant="neutral" text="THREATENED" /> );
    expect( screen.getByText( "THREATENED" ) ).toBeVisible( );
  } );

  it( "shows the icon it's given", ( ) => {
    render( <Chip variant="warning" icon="triangle-exclamation" text="MISSING DATA" /> );
    expect( screen.getByText( warningGlyph ) ).toBeVisible( );
  } );

  it( "shows no icon when it isn't given one", ( ) => {
    render( <Chip variant="warning" text="MISSING DATA" /> );
    expect( screen.queryByText( warningGlyph ) ).toBeNull( );
  } );

  it.each( [
    ["dark", <Chip variant="dark" icon="iconic-plantae" iconSize={13} text="PLANT" />],
    ["warning", <Chip variant="warning" icon="triangle-exclamation" text="MISSING DATA" />],
    ["neutral", <Chip variant="neutral" text="THREATENED" />],
    ["success", <Chip variant="success" icon="sparkle" iconSize={9} text="NEW" />],
  ] )( "renders the %s variant", ( _variant, chip ) => {
    render( chip );
    expect( screen ).toMatchSnapshot( );
  } );
} );
