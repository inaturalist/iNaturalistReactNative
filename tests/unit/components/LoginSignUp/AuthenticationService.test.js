import { setAnalyticsCollectionEnabled } from "@react-native-firebase/analytics";
import {
  API_HOST,
  authenticateUser,
  authenticateUserByAssertion,
  clearAuthCache,
  getJWT,
  isCurrentUser,
  isLoggedIn,
  registerUser,
  signOut,
} from "components/LoginSignUp/AuthenticationService";
import inatjs from "inaturalistjs";
import { navigationRef } from "navigation/navigationUtils";
import nock from "nock";
import RNSInfo, {
  deleteItem,
  getItem,
  IntegrityViolationError,
} from "react-native-sensitive-info";
import { hasAnalyticsConsent } from "sharedHelpers/installData";
import syncFeatureFlags, { cancelFeatureFlagSync } from "sharedHelpers/syncFeatureFlags";
import factory, { makeResponse } from "tests/factory";
import faker from "tests/helpers/faker";

const defaultGetItemImplementation = async ( key, o ) => {
  const serviceName = o?.service || "default";
  const store = RNSInfo.stores.get( serviceName );
  if ( store ) {
    return { value: store.get( key ) || null };
  }
  return null;
};

jest.mock( "sharedHelpers/syncFeatureFlags", ( ) => ( {
  __esModule: true,
  default: jest.fn( ),
  cancelFeatureFlagSync: jest.fn( ),
} ) );

jest.mock( "navigation/navigationUtils", ( ) => ( {
  navigationRef: {
    isReady: jest.fn( ),
    navigate: jest.fn( ),
  },
} ) );

const USERNAME = "some_user";
const PASSWORD = "123456";
const ACCESS_TOKEN = faker.string.sample( );
const ACCESS_TOKEN_AUTHORIZATION_HEADER = `Bearer ${ACCESS_TOKEN}`;
const JWT = "jwt_token";
const USERID = 113113;

const mockUserWithUploadedObs = factory( "RemoteUser", {
  id: USERID,
  login: USERNAME,
  observations_count: 5,
} );

const mockUserWithoutUploadedObs = factory( "RemoteUser", {
  id: USERID,
  login: USERNAME,
  observations_count: 0,
} );

test( "authenticates user", async ( ) => {
  inatjs.users.me.mockResolvedValue( makeResponse( [mockUserWithUploadedObs] ) );
  let signedInUserAtSync;
  jest.mocked( syncFeatureFlags ).mockImplementation( ( ) => {
    signedInUserAtSync = global.realm.objects( "User" ).filtered( "signedIn == true" )[0]?.login;
    return Promise.resolve( );
  } );

  const scope = nock( API_HOST )
    .post( "/oauth/token" )
    .reply( 200, { access_token: ACCESS_TOKEN } )
    .get( "/users/edit.json" )
    .reply( 200, { login: USERNAME, id: USERID } );

  const scope2 = nock( API_HOST, {
    reqheaders: {
      authorization: ACCESS_TOKEN_AUTHORIZATION_HEADER,
    },
  } )
    .get( "/users/api_token.json" )
    .reply( 200, { api_token: JWT } );

  // Authenticate the user
  await expect( isLoggedIn() ).resolves.toEqual( false );
  await expect( authenticateUser( USERNAME, PASSWORD, global.realm ) ).resolves.toEqual( {
    success: true,
    observationsCount: 5,
  } );

  // Make sure user is logged in
  await expect( isCurrentUser( USERNAME ) ).resolves.toEqual( true );
  await expect( isLoggedIn() ).resolves.toEqual( true );

  // Feature flags are refetched once, after the signed-in user is saved
  expect( syncFeatureFlags ).toHaveBeenCalledWith( JWT );
  expect( syncFeatureFlags ).toHaveBeenCalledTimes( 1 );
  expect( signedInUserAtSync ).toEqual( USERNAME );

  // Sign out
  await signOut();
  await expect( isLoggedIn() ).resolves.toEqual( false );
  expect( cancelFeatureFlagSync ).toHaveBeenCalledTimes( 1 );

  scope.done();
  scope2.done();
} );

test( "gives up on registering a user after 40 seconds without a response", async ( ) => {
  const scope = nock( API_HOST )
    .post( "/users.json" )
    .delayConnection( 60_000 )
    .reply( 200 );

  jest.useFakeTimers( { doNotFake: ["nextTick", "setImmediate"] } );
  try {
    const registration = registerUser( {
      email: "some@mail.com",
      login: USERNAME,
      password: PASSWORD,
    } );
    await jest.advanceTimersByTimeAsync( 40_000 );
    await expect( registration ).resolves.toBeUndefined( );
  } finally {
    jest.useRealTimers( );
  }

  scope.done();
} );

test( "registers user", async ( ) => {
  inatjs.users.me.mockResolvedValue( makeResponse( [mockUserWithoutUploadedObs] ) );

  const scope = nock( API_HOST )
    .post( "/oauth/token" )
    .reply( 200, { access_token: ACCESS_TOKEN } )
    .get( "/users/edit.json" )
    .reply( 200, { login: USERNAME, id: USERID } )
    .post( "/users.json" )
    .reply( 200 );

  // Register the user
  await expect( isLoggedIn() ).resolves.toEqual( false );
  await expect( registerUser( "some@mail.com", USERNAME, PASSWORD ) ).resolves.toBeNull( );

  // Log back in
  await expect( authenticateUser( USERNAME, PASSWORD, global.realm ) ).resolves.toEqual( {
    success: true,
    observationsCount: 0,
  } );

  // Make sure user is logged in
  await expect( isCurrentUser( USERNAME ) ).resolves.toEqual( true );
  await expect( isLoggedIn() ).resolves.toEqual( true );

  // Sign out
  await signOut();
  await expect( isLoggedIn() ).resolves.toEqual( false );

  scope.done();
} );

test.each( [
  ["new", "2026-12-07T22:03:10.000Z", null, true],
  [
    "new but already agreed to the terms",
    "2026-12-07T22:03:10.000Z",
    "2026-12-07T22:03:10.000Z",
    false,
  ],
  ["not new", "2023-01-12T20:32:54.000Z", null, false],
] )(
  "reports whether Apple or Google sign-in just created the account: %s",
  async ( _description, createdAt, piConsentAt, expected ) => {
    inatjs.users.me.mockResolvedValue( makeResponse( [mockUserWithoutUploadedObs] ) );

    const scope = nock( API_HOST )
      .post( "/oauth/assertion_token" )
      .reply( 200, { access_token: ACCESS_TOKEN } )
      .get( "/users/edit.json" )
      .reply(
        200,
        {
          login: USERNAME,
          id: USERID,
          created_at: createdAt,
          pi_consent_at: piConsentAt,
        },
        { Date: "Mon, 07 Dec 2026 22:04:00 GMT" },
      );

    await expect(
      authenticateUserByAssertion( "google", "google-access-token", global.realm ),
    ).resolves.toEqual( {
      success: true,
      observationsCount: 0,
      isNewAccount: expected,
    } );

    await signOut();
    scope.done();
  },
);

describe( "Firebase collection on sign-out", ( ) => {
  beforeEach( ( ) => {
    setAnalyticsCollectionEnabled.mockClear( );
  } );

  afterEach( ( ) => {
    hasAnalyticsConsent.mockReturnValue( false );
  } );

  it( "stops when the terms weren't agreed to on the welcome step", async ( ) => {
    await signOut( );
    expect( setAnalyticsCollectionEnabled ).toHaveBeenLastCalledWith( undefined, false );
  } );

  it( "carries on once the terms were agreed to on the welcome step", async ( ) => {
    hasAnalyticsConsent.mockReturnValue( true );
    await signOut( );
    expect( setAnalyticsCollectionEnabled ).not.toHaveBeenCalled( );
  } );
} );

describe( "getJWT 401 handling", ( ) => {
  beforeEach( ( ) => {
    // Reset the isLoggedIn cache — previous tests (e.g. "authenticates user") may
    // have cached isLoggedIn=false after signOut, which would short-circuit getJWT.
    clearAuthCache( );

    // Seed a valid accessToken so isLoggedIn() returns true and triggers JWT refresh
    const service = new Map( );
    service.set( "accessToken", "test-access-token" );
    RNSInfo.stores.set( "app", service );

    navigationRef.isReady.mockReturnValue( true );
    navigationRef.navigate.mockClear( );
    // deleteItem is already a jest.fn() in the mock — clear its call history directly
    deleteItem.mockClear( );
  } );

  afterEach( ( ) => {
    RNSInfo.stores.clear( );
    nock.cleanAll( );
  } );

  it( "does not call signOut on 401", async ( ) => {
    nock( API_HOST )
      .get( "/users/api_token.json" )
      .reply( 401 );

    await getJWT( );

    // signOut deletes "username" from storage; the 401 path should not
    const deletedKeys = deleteItem.mock.calls.map( ( [key] ) => key );
    expect( deletedKeys ).not.toContain( "username" );
  } );

  it( "navigates to LoginStackNavigator on 401 when navigationRef is ready", async ( ) => {
    nock( API_HOST )
      .get( "/users/api_token.json" )
      .reply( 401 );

    await getJWT( );

    expect( navigationRef.navigate ).toHaveBeenCalledWith(
      "LoginStackNavigator",
      { screen: "Login" },
    );
  } );

  it( "does not navigate when navigationRef is not ready", async ( ) => {
    navigationRef.isReady.mockReturnValue( false );

    nock( API_HOST )
      .get( "/users/api_token.json" )
      .reply( 401 );

    await getJWT( );

    expect( navigationRef.navigate ).not.toHaveBeenCalled( );
  } );

  it( "navigates on each 401 response", async ( ) => {
    // React Navigation's navigate() handles duplicate destinations gracefully,
    // so multiple 401 responses navigating to LoginStackNavigator is acceptable.
    nock( API_HOST )
      .get( "/users/api_token.json" )
      .reply( 401 );

    await getJWT( );

    expect( navigationRef.navigate ).toHaveBeenCalledWith(
      "LoginStackNavigator",
      { screen: "Login" },
    );
  } );

  it( "returns null on 401", async ( ) => {
    nock( API_HOST )
      .get( "/users/api_token.json" )
      .reply( 401 );

    const result = await getJWT( );

    expect( result ).toBeNull( );
  } );

  it( "backs off and skips a second refresh attempt shortly after a failure", async ( ) => {
    // Only one interceptor is registered (not .persist()), and net connect
    // is disabled, so a second real request wouldn't silently succeed
    // against the real network.
    const errorSpy = jest.spyOn( console, "error" ).mockImplementation( ( ) => { } );
    nock.disableNetConnect( );
    try {
      const scope = nock( API_HOST )
        .get( "/users/api_token.json" )
        .reply( 401 );

      const countFailureLogs = ( ) => errorSpy.mock.calls.filter(
        ( [msg] ) => typeof msg === "string" && msg.includes( "Token refresh failed" ),
      ).length;

      const firstResult = await getJWT( );
      expect( firstResult ).toBeNull( );
      expect( scope.isDone( ) ).toBe( true );
      expect( countFailureLogs( ) ).toBe( 1 );

      const secondResult = await getJWT( );

      expect( secondResult ).toBeNull( );
      // No new "Token refresh failed" log means getJWT skipped the network
      // call entirely during the backoff window instead of trying (and
      // failing) again.
      expect( countFailureLogs( ) ).toBe( 1 );
    } finally {
      nock.enableNetConnect( );
      errorSpy.mockRestore( );
    }
  } );
} );

describe( "getJWT secure storage integrity handling", ( ) => {
  beforeEach( ( ) => {
    clearAuthCache( );

    const service = new Map( );
    service.set( "accessToken", "test-access-token" );
    service.set( "jwtToken", JWT );
    service.set( "jwtGeneratedAt", Date.now( ).toString( ) );
    RNSInfo.stores.set( "app", service );

    navigationRef.isReady.mockReturnValue( true );
    navigationRef.navigate.mockClear( );
    deleteItem.mockClear( );
    getItem.mockReset( );
    getItem.mockImplementation( defaultGetItemImplementation );
  } );

  afterEach( ( ) => {
    RNSInfo.stores.clear( );
    nock.cleanAll( );
    getItem.mockReset( );
    getItem.mockImplementation( defaultGetItemImplementation );
  } );

  it( "discards corrupted jwtToken, then refreshes on the next getJWT", async ( ) => {
    const refreshedJwt = "refreshed_jwt_token";
    const integrityMessage = (
      "[E_INTEGRITY_VIOLATION] Tampering detected for key \"jwtToken\" in service \"app\"."
    );

    getItem.mockImplementationOnce( async () => {
      throw new IntegrityViolationError( integrityMessage );
    } );

    await expect( getJWT( ) ).rejects.toThrow( integrityMessage );

    expect( deleteItem ).toHaveBeenCalledWith( "jwtToken", { service: "app" } );
    expect( deleteItem ).toHaveBeenCalledWith( "jwtGeneratedAt", { service: "app" } );

    deleteItem.mockClear( );

    const scope = nock( API_HOST, {
      reqheaders: {
        authorization: "Bearer test-access-token",
      },
    } )
      .get( "/users/api_token.json" )
      .reply( 200, { api_token: refreshedJwt } );

    const result = await getJWT( );

    expect( result ).toEqual( refreshedJwt );
    expect( navigationRef.navigate ).not.toHaveBeenCalled( );
    scope.done( );
  } );
} );
