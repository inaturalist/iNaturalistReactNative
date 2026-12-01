import { useNetInfo } from "@react-native-community/netinfo";
import { render } from "@testing-library/react-native";
import initI18next from "i18n/initI18next";
import OfflineNavigationGuard from "navigation/OfflineNavigationGuard";
import React from "react";
import { Alert } from "react-native";

const mockGoBack = jest.fn( );
let mockOnStateChange;

jest.mock( "navigation/navigationUtils", ( ) => ( {
  navigationRef: {
    current: {
      getCurrentRoute: ( ) => ( { name: "Login" } ),
      goBack: ( ...args ) => mockGoBack( ...args ),
    },
  },
} ) );

jest.mock( "@react-navigation/native", ( ) => ( {
  NavigationContainer: ( { onStateChange, children } ) => {
    mockOnStateChange = onStateChange;
    return children;
  },
} ) );

jest.mock( "@rozenite/react-navigation-plugin", ( ) => ( {
  useReactNavigationDevTools: jest.fn( ),
} ) );

jest.mock( "sharedHelpers/tracking", ( ) => ( {
  logFirebaseScreenView: jest.fn( ),
} ) );

const arriveAtLogin = isConnected => {
  useNetInfo.mockReturnValue( { isConnected } );
  render( <OfflineNavigationGuard /> );
  mockOnStateChange( );
};

describe( "OfflineNavigationGuard", ( ) => {
  let alertSpy;

  beforeAll( async ( ) => {
    await initI18next( );
  } );

  beforeEach( ( ) => {
    jest.clearAllMocks( );
    alertSpy = jest.spyOn( Alert, "alert" ).mockImplementation( ( ) => {} );
  } );

  it( "sends the user back from Login with an alert when offline", ( ) => {
    arriveAtLogin( false );

    expect( mockGoBack ).toHaveBeenCalledTimes( 1 );
    expect( alertSpy ).toHaveBeenCalledWith(
      "Internet Connection Required",
      "Please try again when you are connected to the Internet.",
    );
  } );

  it( "leaves the user on Login when online", ( ) => {
    arriveAtLogin( true );

    expect( mockGoBack ).not.toHaveBeenCalled( );
    expect( alertSpy ).not.toHaveBeenCalled( );
  } );

  it( "leaves the user on Login while the connection state is not known yet", ( ) => {
    arriveAtLogin( null );

    expect( mockGoBack ).not.toHaveBeenCalled( );
    expect( alertSpy ).not.toHaveBeenCalled( );
  } );
} );
