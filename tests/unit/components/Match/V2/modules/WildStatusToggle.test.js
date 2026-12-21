import { render, screen, userEvent } from "@testing-library/react-native";
import WildStatusToggle from "components/Match/V2/modules/WildStatusToggle";
import initI18next from "i18n/initI18next";
import React from "react";

const WILD = "MatchV2.wildStatus.wild";
const CAPTIVE = "MatchV2.wildStatus.captive";

describe( "WildStatusToggle", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( );
  } );

  it.each( [
    ["wild", false, WILD, CAPTIVE],
    ["captive", true, CAPTIVE, WILD],
  ] )( "selects %s", ( _status, captive, selectedID, otherID ) => {
    render( <WildStatusToggle captive={captive} onChange={jest.fn( )} /> );
    expect( screen.getByTestId( selectedID ) ).toBeChecked( );
    expect( screen.getByTestId( otherID ) ).not.toBeChecked( );
  } );

  it.each( [
    ["captive", false, CAPTIVE, true],
    ["wild", true, WILD, false],
  ] )( "changes to %s", async ( _status, captive, pressedID, expected ) => {
    const onChange = jest.fn( );
    render( <WildStatusToggle captive={captive} onChange={onChange} /> );
    await userEvent.press( screen.getByTestId( pressedID ) );
    expect( onChange ).toHaveBeenCalledTimes( 1 );
    expect( onChange ).toHaveBeenCalledWith( expected );
  } );

  it( "doesn't report a change when the selected option is pressed again", async ( ) => {
    const onChange = jest.fn( );
    render( <WildStatusToggle captive={false} onChange={onChange} /> );
    await userEvent.press( screen.getByTestId( WILD ) );
    expect( onChange ).not.toHaveBeenCalled( );
  } );
} );
