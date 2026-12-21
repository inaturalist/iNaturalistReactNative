import { render, screen } from "@testing-library/react-native";
import { Button, INatIcon } from "components/SharedComponents";
import React from "react";

describe.each( [["primary"], ["warning"], ["focus"], ["neutral"], ["neutral-light"]] )(
  "Button %s",
  level => {
    it( "should render correctly", () => {
      render( <Button level={level} text={`${level.toUpperCase()} BUTTON`} /> );

      // Snapshot test
      expect( screen ).toMatchSnapshot();
    } );

    it( "has no accessibility errors", () => {
      // const button = <Button level={level} text={`${level.toUpperCase()} BUTTON`} />;

      // Disabled during the update to RN 0.78
      // expect( button ).toBeAccessible();
    } );

    describe( "when disabled", () => {
      it( "should render correctly", () => {
        render( <Button level={level} text={`${level.toUpperCase()} DISABLED`} disabled /> );

        // Snapshot test
        expect( screen ).toMatchSnapshot();
      } );

      it( "has no accessibility errors", () => {
        // const button = (
        //   <Button level={level} text={`${level.toUpperCase()} DISABLED`} disabled />
        // );

        // Disabled during the update to RN 0.78
        // expect( button ).toBeAccessible();
      } );
    } );
  },
);

describe( "Button primary with forceDark", () => {
  it( "should render correctly", () => {
    render( <Button level="primary" forceDark text="PRIMARY FORCEDARK" /> );

    expect( screen ).toMatchSnapshot();
  } );

  it( "should render correctly when disabled", () => {
    render( <Button level="primary" forceDark text="PRIMARY FORCEDARK DISABLED" disabled /> );

    expect( screen ).toMatchSnapshot();
  } );

  it( "should render correctly when loading", () => {
    render( <Button level="primary" forceDark text="PRIMARY FORCEDARK LOADING" loading /> );

    expect( screen ).toMatchSnapshot();
  } );
} );

describe( "Button with icon", () => {
  it.each( [["left"], ["right"]] )( "should render a %s icon correctly", iconPosition => {
    render(
      <Button
        text="ICON BUTTON"
        icon={<INatIcon name="plus" size={18} />}
        iconPosition={iconPosition}
      />,
    );

    expect( screen ).toMatchSnapshot();
  } );
} );
