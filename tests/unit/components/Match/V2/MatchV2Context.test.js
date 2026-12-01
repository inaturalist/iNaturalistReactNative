import { render, renderHook, screen } from "@testing-library/react-native";
import { MatchV2Provider, useMatchV2 } from "components/Match/V2/MatchV2Context";
import React from "react";
import { Text } from "react-native";

const ACTION_NAMES = [
  "save",
  "discard",
  "goBack",
  "editObservation",
  "chooseAlternative",
  "selectIconicTaxon",
  "openTaxonSearch",
  "openTaxonDetails",
  "openMediaViewer",
  "addMedia",
  "addLocation",
  "openLocationPicker",
  "openDatePicker",
  "setCaptive",
  "retry",
];

const makeActions = ( ) => Object.fromEntries( ACTION_NAMES.map( name => [name, jest.fn( )] ) );

describe( "MatchV2Context", ( ) => {
  it( "gives components the state, observation, and actions", ( ) => {
    const actions = makeActions( );
    const Reader = ( ) => {
      const { state, observation, actions: { goBack } } = useMatchV2( );
      goBack( );
      return <Text>{`${state.kind} ${observation.uuid}`}</Text>;
    };
    render(
      <MatchV2Provider
        state={{ kind: "species" }}
        observation={{ uuid: "obs-1" }}
        actions={actions}
      >
        <Reader />
      </MatchV2Provider>,
    );
    expect( screen.getByText( "species obs-1" ) ).toBeVisible( );
    expect( actions.goBack ).toHaveBeenCalled( );
  } );

  it( "throws when used outside the provider", ( ) => {
    jest.spyOn( console, "error" ).mockImplementation( ( ) => undefined );
    expect( ( ) => renderHook( ( ) => useMatchV2( ) ) ).toThrow( /MatchV2Provider/ );
  } );
} );
