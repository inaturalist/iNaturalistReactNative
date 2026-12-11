import { logEvent } from "@react-native-firebase/analytics";
import { Platform } from "react-native";
import {
  checkLocationAccuracy,
  PERMISSIONS,
  requestMultiple,
  RESULTS,
} from "react-native-permissions";
import { requestLocationPermissions } from "sharedHelpers/permissions";

const IOS_WHEN_IN_USE = PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
const FINE = PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
const COARSE = PERMISSIONS.ANDROID.ACCESS_COARSE_LOCATION;

const locationResults = ( ) => logEvent.mock.calls
  .filter( ( [, eventName] ) => eventName === "location_permission_result" )
  .map( ( [, , params] ) => params );

beforeEach( ( ) => {
  logEvent.mockClear( );
} );

describe( "requestLocationPermissions on iOS", ( ) => {
  const answer = status => {
    requestMultiple.mockResolvedValueOnce( { [IOS_WHEN_IN_USE]: status } );
  };

  it( "logs granted and precise when the prompt is allowed with precise location", async ( ) => {
    answer( RESULTS.GRANTED );
    checkLocationAccuracy.mockResolvedValueOnce( "full" );
    await requestLocationPermissions( "onboarding" );
    expect( locationResults( ) ).toEqual( [
      { status: "granted", context: "onboarding", precise: 1 },
    ] );
  } );

  it( "logs precise 0 when Precise Location is turned off", async ( ) => {
    answer( RESULTS.GRANTED );
    checkLocationAccuracy.mockResolvedValueOnce( "reduced" );
    await requestLocationPermissions( "other" );
    expect( locationResults( ) ).toEqual( [
      { status: "granted", context: "other", precise: 0 },
    ] );
  } );

  it( "logs denied without precise when the prompt is refused", async ( ) => {
    answer( RESULTS.BLOCKED );
    await requestLocationPermissions( "onboarding" );
    expect( locationResults( ) ).toEqual( [
      { status: "denied", context: "onboarding" },
    ] );
  } );
} );

describe( "requestLocationPermissions on Android", ( ) => {
  const originalOS = Platform.OS;

  beforeEach( ( ) => {
    Platform.OS = "android";
  } );

  afterEach( ( ) => {
    Platform.OS = originalOS;
  } );

  // LOCATION_PERMISSIONS was built for iOS when the module loaded, so the
  // request uses iOS keys, but the mocked answers use Android's
  const answer = ( { fine, coarse } ) => {
    requestMultiple.mockResolvedValueOnce( { [FINE]: fine, [COARSE]: coarse } );
  };

  it( "logs granted and precise when precise location is allowed", async ( ) => {
    answer( { fine: RESULTS.GRANTED, coarse: RESULTS.GRANTED } );
    await requestLocationPermissions( "onboarding" );
    expect( locationResults( ) ).toEqual( [
      { status: "granted", context: "onboarding", precise: 1 },
    ] );
  } );

  it( "logs granted with precise 0 when only approximate location is allowed", async ( ) => {
    answer( { fine: RESULTS.DENIED, coarse: RESULTS.GRANTED } );
    await requestLocationPermissions( "onboarding" );
    expect( locationResults( ) ).toEqual( [
      { status: "granted", context: "onboarding", precise: 0 },
    ] );
  } );

  it( "logs denied when the first prompt is refused", async ( ) => {
    answer( { fine: RESULTS.DENIED, coarse: RESULTS.DENIED } );
    await requestLocationPermissions( "other" );
    expect( locationResults( ) ).toEqual( [{ status: "denied", context: "other" }] );
  } );

  it( "logs denied when the request comes back blocked", async ( ) => {
    answer( { fine: RESULTS.BLOCKED, coarse: RESULTS.BLOCKED } );
    await requestLocationPermissions( "other" );
    expect( locationResults( ) ).toEqual( [{ status: "denied", context: "other" }] );
  } );
} );
