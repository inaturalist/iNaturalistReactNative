import { render, screen, userEvent } from "@testing-library/react-native";
import SegmentedControl from "components/SharedComponents/SegmentedControl";
import React from "react";

const OPTIONS = [
  { value: "wild", label: "Wild", testID: "SegmentedControl.wild" },
  { value: "captive", label: "Captive/cultivated", testID: "SegmentedControl.captive" },
];

const renderControl = ( {
  value = "wild",
  onChange = jest.fn( ),
} = {} ) => {
  render(
    <SegmentedControl
      options={OPTIONS}
      value={value}
      onChange={onChange}
      accessibilityLabel="Wild status"
    />,
  );
};

describe( "SegmentedControl", ( ) => {
  it.each( [
    ["wild", "wild", "SegmentedControl.wild", "SegmentedControl.captive"],
    ["captive", "captive", "SegmentedControl.captive", "SegmentedControl.wild"],
  ] )( "selects %s", ( _status, value, selectedID, otherID ) => {
    renderControl( { value } );
    expect( screen.getByTestId( selectedID ) ).toBeChecked( );
    expect( screen.getByTestId( otherID ) ).not.toBeChecked( );
  } );

  it( "changes to the pressed option", async ( ) => {
    const onChange = jest.fn( );
    renderControl( { onChange } );
    await userEvent.press( screen.getByTestId( "SegmentedControl.captive" ) );
    expect( onChange ).toHaveBeenCalledTimes( 1 );
    expect( onChange ).toHaveBeenCalledWith( "captive" );
  } );

  it( "doesn't report a change when the selected option is pressed again", async ( ) => {
    const onChange = jest.fn( );
    renderControl( { onChange } );
    await userEvent.press( screen.getByTestId( "SegmentedControl.wild" ) );
    expect( onChange ).not.toHaveBeenCalled( );
  } );

  it.each( [
    ["wild", "wild"],
    ["captive", "captive"],
  ] )( "renders the %s selected state", ( _status, value ) => {
    renderControl( { value } );
    expect( screen ).toMatchSnapshot( );
  } );
} );
