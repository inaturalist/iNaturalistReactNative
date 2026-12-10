import { render, screen } from "@testing-library/react-native";
import { Chip } from "components/SharedComponents";
import React from "react";

describe( "Chip", ( ) => {
  it( "is read as one element, named by its text", ( ) => {
    render( <Chip variant="warning" icon="triangle-exclamation" text="MISSING DATA" /> );
    expect( screen.getByLabelText( "MISSING DATA" ) ).toHaveProp( "accessible", true );
  } );
} );
