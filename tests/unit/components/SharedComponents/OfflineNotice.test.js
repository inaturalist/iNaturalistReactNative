import { fireEvent, render, screen } from "@testing-library/react-native";
import OfflineNotice from "components/SharedComponents/OfflineNotice";
import i18next from "i18next";
import React from "react";

describe( "OfflineNotice", ( ) => {
  it( "should throw without an onPress prop", ( ) => {
    expect( ( ) => render( <OfflineNotice /> ) ).toThrow( );
  } );

  it( "should be pressable", ( ) => {
    const onPress = jest.fn( );
    render( <OfflineNotice onPress={onPress} /> );
    const notice = screen.getByLabelText( i18next.t( "Internet-Connection-Required" ) );
    fireEvent.press( notice );
    expect( onPress ).toHaveBeenCalled( );
  } );

  it( "should show the message in dark gray by default", ( ) => {
    render( <OfflineNotice onPress={jest.fn( )} /> );
    expect(
      screen.getByText( i18next.t( "You-are-offline-Tap-to-try-again" ) ),
    ).toHaveStyle( { color: "rgba(69, 69, 69, 1)" } );
  } );

  it( "should show the message in the color passed in", ( ) => {
    render( <OfflineNotice onPress={jest.fn( )} color="red" /> );
    expect(
      screen.getByText( i18next.t( "You-are-offline-Tap-to-try-again" ) ),
    ).toHaveStyle( { color: "red" } );
  } );
} );
