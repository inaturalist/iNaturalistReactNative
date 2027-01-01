import { fireEvent, screen } from "@testing-library/react-native";
import ObsDetailsDefaultModeHeaderRight
  from "components/ObsDetailsDefaultMode/ObsDetailsDefaultModeHeaderRight";
import React from "react";
import useLocalObservation from "sharedHooks/useLocalObservation";
import factory from "tests/factory";
import { renderComponent } from "tests/helpers/render";

const mockNavigate = jest.fn( );
const mockSetOptions = jest.fn( );
jest.mock( "@react-navigation/native", ( ) => ( {
  ...jest.requireActual( "@react-navigation/native" ),
  useNavigation: ( ) => ( {
    navigate: mockNavigate,
    setOptions: mockSetOptions,
  } ),
} ) );

jest.mock( "sharedHooks/useLocalObservation", ( ) => ( {
  __esModule: true,
  default: jest.fn( ),
} ) );

const pressEditButton = localObservation => {
  useLocalObservation.mockReturnValue( { localObservation } );
  renderComponent(
    <ObsDetailsDefaultModeHeaderRight
      belongsToCurrentUser
      observationId={1}
      uuid="some-uuid"
      refetchSubscriptions={jest.fn( )}
    />,
  );
  const { headerRight: HeaderRight } = mockSetOptions.mock.lastCall[0];
  renderComponent( <HeaderRight /> );
  fireEvent.press( screen.getByTestId( "ObsDetail.editButton" ) );
};

describe( "ObsDetailsDefaultModeHeaderRight", ( ) => {
  beforeEach( ( ) => {
    jest.clearAllMocks( );
  } );

  it( "opens ObsEdit for a local observation", ( ) => {
    pressEditButton( factory( "LocalObservation" ) );
    expect( mockNavigate ).toHaveBeenCalledWith( "ObsEdit", undefined );
  } );

  it( "does not open ObsEdit when there is no local observation", ( ) => {
    pressEditButton( null );
    expect( mockNavigate ).not.toHaveBeenCalled( );
  } );
} );
