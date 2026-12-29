import { logEvent } from "@react-native-firebase/analytics";
import { screen, userEvent } from "@testing-library/react-native";
import LocationPermissionGate from "components/SharedComponents/LocationPermissionGate";
import React from "react";
import {
  checkMultiple,
  PERMISSIONS,
  requestMultiple,
  RESULTS,
} from "react-native-permissions";
import { renderComponent } from "tests/helpers/render";

const IOS_WHEN_IN_USE = PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;

const locationResults = ( ) => logEvent.mock.calls
  .filter( ( [, eventName] ) => eventName === "location_permission_result" )
  .map( ( [, , params] ) => params );

describe( "LocationPermissionGate", ( ) => {
  beforeEach( ( ) => {
    logEvent.mockClear( );
  } );

  it( "logs the answer when the user asks for location from the gate", async ( ) => {
    checkMultiple.mockResolvedValueOnce( { [IOS_WHEN_IN_USE]: RESULTS.DENIED } );
    requestMultiple.mockResolvedValueOnce( { [IOS_WHEN_IN_USE]: RESULTS.GRANTED } );
    renderComponent( <LocationPermissionGate withoutNavigation /> );

    await userEvent.press( await screen.findByText( "USE LOCATION" ) );

    expect( requestMultiple ).toHaveBeenLastCalledWith( [IOS_WHEN_IN_USE] );
    expect( locationResults( ) ).toEqual( [
      { status: "granted", context: "other", precise: 1 },
    ] );
  } );

  it( "doesn't log anything when it only checks the permission", async ( ) => {
    checkMultiple.mockResolvedValueOnce( { [IOS_WHEN_IN_USE]: RESULTS.DENIED } );
    renderComponent( <LocationPermissionGate withoutNavigation /> );

    expect( await screen.findByText( "USE LOCATION" ) ).toBeVisible( );
    expect( locationResults( ) ).toEqual( [] );
  } );
} );
