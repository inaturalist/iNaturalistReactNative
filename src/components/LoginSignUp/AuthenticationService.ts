import type { QueryClient } from "@tanstack/query-core";
import { getUserAgent } from "api/userAgent";
import { fetchUserEmailAvailable, fetchUserMe } from "api/users";
import type { ApiResponse, ApisauceInstance } from "apisauce";
import { create } from "apisauce";
import {
  computerVisionPath,
  photoLibraryPhotosPath,
  photoUploadPath,
  rotatedOriginalPhotosPath,
  soundUploadPath,
} from "appConstants/paths";
import { getInatLocaleFromSystemLocale } from "i18n/initI18next";
import i18next from "i18next";
import rs from "jsrsasign";
import { navigationRef } from "navigation/navigationUtils";
import { Alert, Platform } from "react-native";
import * as RNLocalize from "react-native-localize";
import RNRestart from "react-native-restart";
import {
  deleteItem,
  ErrorCode,
  getItem,
  hasItem,
  SensitiveInfoError,
  setItem,
} from "react-native-sensitive-info";
import Realm, { UpdateMode } from "realm";
import realmConfig from "realmModels/index";
import { hasAnalyticsConsent } from "sharedHelpers/analyticsState";
import changeLanguage from "sharedHelpers/changeLanguage";
import { EnvConfig } from "sharedHelpers/envConfig";
import { getInstallID } from "sharedHelpers/installData";
import { log, logFileDirectory, logWithoutRemote } from "sharedHelpers/logger";
import removeAllFilesFromDirectory from "sharedHelpers/removeAllFilesFromDirectory";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import syncFeatureFlags, { cancelFeatureFlagSync } from "sharedHelpers/syncFeatureFlags";
import { setFirebaseDataCollectionEnabled } from "sharedHelpers/tracking";
import useStore from "stores/useStore";
import zustandMMKVBackingStorage from "stores/zustandMMKVBackingStorage";

import isNewAccount from "./isNewAccount";

// Keys for login data in sensitive storage
const JWT_TOKEN_KEY = "jwtToken";
const JWT_GENERATED_AT_KEY = "jwtGeneratedAt";
const USERNAME_KEY = "username";
const ACCESS_TOKEN_KEY = "accessToken";

function isDebugModeSync( ): boolean {
  return useStore.getState().layout.debugModeEnabled === true;
}

const logger = log.extend( "AuthenticationService" );
// The remote transport in the default logger uses many of the methods in this
// module. Using a separate logger that only writes to disk avoids some
// potential for infinite loops.
const localLogger = logWithoutRemote.extend( "AuthenticationService" );

const logDebugInfo = ( infoText: string ): void => {
  if ( !isDebugModeSync( ) ) {
    return;
  }
  localLogger.info( infoText );
};

// Base API domain can be overridden (in case we want to use staging URL) -
// either by placing it in .env file, or in an environment variable.
const API_HOST: string = EnvConfig.OAUTH_API_URL
 || process.env.OAUTH_API_URL
 || "https://www.inaturalist.org";

// JWT Tokens expire after 30 mins - consider 25 mins as the max time
// (safe margin). Actually they expire in 24 hours, but ideally they would
// expire every 30 mins, so might as well be futureproof.
const JWT_EXPIRATION_MINS = 25;
const REGISTER_USER_TIMEOUT_MS = 40_000;

interface AuthCache {
  isLoggedIn: boolean | null;
  lastChecked: number | null;
  cacheTimeout: number;
}

/**
 * Cache for isLoggedIn, to avoid making too many calls to getItem
 */
const authCache: AuthCache = {
  isLoggedIn: null,
  lastChecked: null,
  cacheTimeout: 5000,
};

// module-level tracking of jwt failures. This works around a
// fault where different parties were competing for retries
// during downtime or cascading auth failure, sometimes requring
// user-initiated app restart to heal.
let jwtRefreshFailureCount = 0;
let jwtRefreshFailedAt: number | null = null;
const JWT_REFRESH_BACKOFF_BASE_MS = 5_000;
const JWT_REFRESH_BACKOFF_MAX_MS = 60_000;

/**
 * Clear cache for isLoggedIn, and any JWT refresh failure backoff.
 */
const clearAuthCache = ( ): void => {
  authCache.isLoggedIn = null;
  authCache.lastChecked = null;
  jwtRefreshFailureCount = 0;
  jwtRefreshFailedAt = null;
};

async function getSensitiveItem(
  key: string,
  options = {
    service: "app" as const,
  },
) {
  let exists;
  try {
    exists = await hasItem( key, options );
  } catch ( e ) {
    if ( e instanceof SensitiveInfoError ) {
      localLogger.info(
        `hasItem error for ${key}: ${e.message}`,
      );
    }
    throw e;
  }
  if ( !exists ) {
    return null;
  }

  try {
    const item = await getItem( key, options );
    return item?.value ?? null;
  } catch ( e ) {
    if ( e instanceof SensitiveInfoError ) {
      switch ( e.code ) {
        case ErrorCode.NotFound:
          // Value doesn't exist
          logDebugInfo( `getItem not available for ${key}` );
          break;
        case ErrorCode.IntegrityViolation:
          try {
            if ( key === JWT_TOKEN_KEY ) {
              logDebugInfo( "IntegrityViolation error for jwtToken, trying deleting" );
              await deleteItem( JWT_TOKEN_KEY, options );
              await deleteItem( JWT_GENERATED_AT_KEY, options );
            }
            clearAuthCache( );
          } catch ( deleteError ) {
            if ( deleteError instanceof SensitiveInfoError ) {
              logDebugInfo(
                `Error deleting jwtToken or jwtGeneratedAt: ${deleteError.message}`,
              );
            }
          }
          break;
        default:
          logDebugInfo( `getItem unknown error for ${key}: ${e.message}` );
          break;
      }
    }
    throw e;
  }
}

async function setSensitiveItem( key: string, value: string, options = {} ) {
  const actualOptions = {
    // I put the key as overridable by actual options propped in,
    // in case someone wants to build a separate slice at one point.
    service: "app" as const,
    ...options,
    accessControl: "none" as const,
  };
  try {
    const result = await setItem( key, value, actualOptions );
    clearAuthCache( );
    return result;
  } catch ( e ) {
    if ( e instanceof SensitiveInfoError ) {
      logDebugInfo(
        `setItem error for ${key}, ${e.code} ${e.message}`,
      );
    }
    throw e;
  }
}

async function deleteSensitiveItem(
  key: string,
  options = {
    service: "app" as const,
  },
) {
  try {
    const result = await deleteItem( key, options );
    clearAuthCache( );
    return result;
  } catch ( e ) {
    if ( e instanceof SensitiveInfoError ) {
      logDebugInfo(
        `deleteItem error for ${key}, ${e.code} ${e.message}`,
      );
    }
    throw e;
  }
}

/**
 * Creates base API client for all requests
 * @param additionalHeaders any additional headers that will be passed to the API
 */
const createAPI = ( additionalHeaders?: { [header: string]: string } ) => create( {
  baseURL: API_HOST,
  headers: {
    "User-Agent": getUserAgent(),
    "X-Installation-ID": getInstallID( ),
    ...additionalHeaders,
  },
} );

/**
 * Returns whether we're currently logged in.
 *
 * @returns {Promise<boolean>}
 */
const isLoggedIn = async (): Promise<boolean> => {
  const now = Date.now();

  // if cached value is fresh, return it before checking storage
  if (
    authCache.isLoggedIn !== null
    && authCache.lastChecked
    && ( now - authCache.lastChecked ) < authCache.cacheTimeout
  ) {
    return authCache.isLoggedIn;
  }

  try {
    const accessToken = await getSensitiveItem( ACCESS_TOKEN_KEY );
    const result = typeof accessToken === "string";

    authCache.isLoggedIn = result;
    authCache.lastChecked = now;

    return result;
  } catch ( error ) {
    console.warn( "Auth check failed:", error );
    return false;
  }
};

/**
 * Returns whether sensitive storage holds any login data, e.g. left in the
 * iOS Keychain by an earlier install.
 *
 * @returns {Promise<boolean>}
 */
const hasSavedLoginData = async (): Promise<boolean> => {
  try {
    const options = { service: "app" };
    const found = await Promise.all( [
      hasItem( JWT_TOKEN_KEY, options ),
      hasItem( JWT_GENERATED_AT_KEY, options ),
      hasItem( USERNAME_KEY, options ),
      hasItem( ACCESS_TOKEN_KEY, options ),
    ] );
    return found.some( Boolean );
  } catch ( _error ) {
    // Can not tell, so assume there is something to wipe
    return true;
  }
};

/**
 * Deletes the OAuth access token from sensitive storage. Used for debug flows
 * that need to test re-login without a full sign-out.
 *
 * @returns {Promise<void>}
 */
const deleteAccessToken = async (): Promise<void> => {
  await deleteSensitiveItem( ACCESS_TOKEN_KEY );
};

/**
 * Signs out the user
 *
 * @returns {Promise<void>}
 */
const signOut = async (
  options: {
    realm?: Realm;
    clearRealm?: boolean;
    queryClient?: QueryClient;
  } = {
    clearRealm: false,
    queryClient: undefined,
  },
) => {
  cancelFeatureFlagSync( );
  // This makes sure also any cookies will be deleted too (MOB-589)
  const apiClient = createAPI();
  // Don't await on this endpoint, to not delay the signout process
  apiClient.get( "/logout" );

  // Delete the React Query cache. FWIW, this should *not* be optional, but
  // the checkForSignedInUser needs to call this and that doesn't have access
  // to the React Query context (maybe it could...)
  options.queryClient?.getQueryCache( ).clear( );

  // Firebase data collection stops on signout, unless the terms were agreed
  // to on the onboarding Welcome step
  if ( !hasAnalyticsConsent( ) ) setFirebaseDataCollectionEnabled( false );

  // switch the app back to the system locale when a user signs out
  const systemLocale = getInatLocaleFromSystemLocale( );
  changeLanguage( systemLocale );

  await deleteSensitiveItem( JWT_TOKEN_KEY );
  await deleteSensitiveItem( JWT_GENERATED_AT_KEY );
  await deleteSensitiveItem( USERNAME_KEY );
  await deleteSensitiveItem( ACCESS_TOKEN_KEY );

  // clear all directories containing user generated data within Documents Directory
  await removeAllFilesFromDirectory( computerVisionPath );
  await removeAllFilesFromDirectory( photoLibraryPhotosPath );
  await removeAllFilesFromDirectory( photoUploadPath );
  await removeAllFilesFromDirectory( rotatedOriginalPhotosPath );
  await removeAllFilesFromDirectory( soundUploadPath );

  await removeAllFilesFromDirectory( logFileDirectory );

  // delete all keys from mmkv
  zustandMMKVBackingStorage.clearAll( );

  if ( options.clearRealm ) {
    if ( options.realm ) {
      // Delete all the records in the realm db, including the ones accessible
      // through the copy of realm provided by RealmProvider
      options.realm.beginTransaction();
      try {
        options.realm.deleteAll();
        options.realm.commitTransaction();
      } catch ( _realmError ) {
        options.realm.cancelTransaction();
        // If we failed to wipe all the data in realm, delete the realm file.
        // Note that deleting the realm file *all* the time seems to cause
        // problems in Android when the app is force quit, as in sometimes it
        // seems to just delete the file even if you didn't sign out
        Realm.deleteFile( realmConfig );
      }
    }
  }

  RNRestart.restart( );
};

/**
 * Encodes a JWT. Lifted from react-native-jwt-io
 * https://github.com/maxweb4u/react-native-jwt-io/blob/7f926da46ff536dbb531dd8ae7177ab4ff28c43f/src/jwt.js#L21
 */
const encodeJWT = ( payload: object, key: string, algorithm?: string ) => {
  algorithm = typeof algorithm !== "undefined"
    ? algorithm
    : "HS256";
  return rs.jws.JWS.sign(
    algorithm,
    JSON.stringify( { alg: algorithm, typ: "JWT" } ),
    JSON.stringify( payload ),
    key,
  );
};

/**
 * Returns the access token to be used in case of an anonymous JWT (e.g. used
 * when getting taxon suggestions)
 * @returns encoded anonymous JWT
 */
const getAnonymousJWT = (): string => {
  const claims = {
    application: Platform.OS,
    exp: Date.now() / 1000 + 300,
  };

  return encodeJWT( claims, EnvConfig.JWT_ANONYMOUS_API_SECRET || "not-a-real-secret", "HS512" );
};

// Shared promise for any in-flight token refresh. Concurrent callers that
// find the token stale will all await this same request rather than each
// firing their own, preventing a ton of requests against /users/api_token.json
// during downtime.
let jwtRefreshPromise: Promise<string | null> | null = null;

const jwtRefreshBackoffRemainingMs = ( ): number => {
  if ( !jwtRefreshFailedAt || jwtRefreshFailureCount === 0 ) { return 0; }
  const backoff = Math.min(
    // 2^1, 2^2, 2^3........
    JWT_REFRESH_BACKOFF_BASE_MS * 2 ** ( jwtRefreshFailureCount - 1 ),
    JWT_REFRESH_BACKOFF_MAX_MS,
  );
  return Math.max( backoff - ( Date.now( ) - jwtRefreshFailedAt ), 0 );
};

const recordJwtRefreshFailure = ( ): void => {
  jwtRefreshFailureCount += 1;
  jwtRefreshFailedAt = Date.now( );
};

const recordJwtRefreshSuccess = ( ): void => {
  jwtRefreshFailureCount = 0;
  jwtRefreshFailedAt = null;
};

async function fetchFreshJWT( logContext: string | null ): Promise<string | null> {
  try {
    const accessToken = await getSensitiveItem( ACCESS_TOKEN_KEY );
    // accessToken should always be a string here, since we're logged in,
    // i.e. in the function call to loggedIn() above we must have found accessToken
    // to not be null at least in the last 5000 ms
    const api = createAPI( { Authorization: `Bearer ${accessToken}` } );
    let response;
    try {
      response = await api.get<{api_token: string}>( "/users/api_token.json" );
    } catch ( getUsersApiTokenError ) {
      logger.error( "Failed to fetch JWT: ", getUsersApiTokenError );
      recordJwtRefreshFailure( );
      if ( !getUsersApiTokenError ) { return null; }
      throw getUsersApiTokenError;
    }

    if ( !response.ok ) {
      logger.error(
        `JWT [${logContext}]: Token refresh failed - status: ${response.status}`,
        `- originalError: ${response.originalError} - problem: ${response.problem}`,
      );
      recordJwtRefreshFailure( );
      // this deletes the user JWT and saved login details when a user is not
      // actually signed in anymore for example, if they installed, deleted,
      // and reinstalled the app without logging out
      if ( response.status === 401 ) {
        if ( logContext ) {
          logger.info( `JWT [${logContext}]: User unauthorized, navigating to login` );
        }
        if ( navigationRef.isReady( ) ) {
          navigationRef.navigate( "LoginStackNavigator", { screen: "Login" } );
        }
      }
      return null;
    }

    // Get newest JWT Token
    const newJwtToken = response.data?.api_token;
    if ( !newJwtToken ) {
      recordJwtRefreshFailure( );
      throw new Error( "Fetched empty JWT" );
    }
    const newJwtGeneratedAt = Date.now();

    await setSensitiveItem( JWT_TOKEN_KEY, newJwtToken );
    await setSensitiveItem( JWT_GENERATED_AT_KEY, newJwtGeneratedAt.toString() );

    recordJwtRefreshSuccess( );

    if ( logContext ) {
      logger.info( `JWT [${logContext}]: Token refreshed successfully` );
    }

    return newJwtToken;
  } finally {
    jwtRefreshPromise = null;
  }
}

/**
 * Returns most recent JWT (JSON Web Token) for API authentication - renews the token if necessary
 *
 * @param allowAnonymousJWT (optional=false) if true and user is not
 *  logged-in, use anonymous JWT
 * @returns {Promise<string|*>}
 */
const getJWT = async (
  allowAnonymousJWT = false,
  logContext: string | null = null,
): Promise<string | null> => {
  const jwtToken: string | null | undefined = await getSensitiveItem( JWT_TOKEN_KEY );
  const storedJwtGeneratedAt = await getSensitiveItem( JWT_GENERATED_AT_KEY );
  let jwtGeneratedAt: number | null = null;
  if ( storedJwtGeneratedAt ) {
    jwtGeneratedAt = parseInt( storedJwtGeneratedAt, 10 );
  }

  const loggedIn = await isLoggedIn();

  if ( !loggedIn && allowAnonymousJWT ) {
    // User not logged in, and anonymous JWT is allowed - return it
    if ( logContext ) {
      logger.info( `JWT [${logContext}]: Using anonymous JWT for non-logged-in user` );
    }
    return getAnonymousJWT();
  }

  if ( !loggedIn ) {
    if ( logContext ) {
      logger.info( `JWT [${logContext}]: User not logged in, returning null` );
    }
    return null;
  }

  if (
    !jwtToken
    || ( jwtGeneratedAt && ( Date.now() - jwtGeneratedAt ) / 1000 > JWT_EXPIRATION_MINS * 60 )
  ) {
    // JWT Tokens expire after 30 mins - if the token is non-existent or older
    // than 25 mins (safe margin) - ask for a new one.
    // If a refresh is already in-flight, return that shared promise instead
    // of starting a second concurrent request.
    if ( !jwtRefreshPromise ) {
      // skip the fetch (and return null) if we're still waiting on backoff
      if ( jwtRefreshBackoffRemainingMs() > 0 ) {
        return jwtToken ?? null;
      }
      jwtRefreshPromise = fetchFreshJWT( logContext );
    }
    return jwtRefreshPromise;
  }
  // Current JWT token is still fresh/valid - return it as-is
  return jwtToken;
};

const showErrorAlert = ( errorText: string ) => {
  Alert.alert(
    "",
    errorText,
  );
};

interface RailsApiResponse {
  error_description?: string;
}

interface OauthTokenResponse extends RailsApiResponse {
  access_token?: string;
}

function errorDescriptionFromResponse( response: ApiResponse<OauthTokenResponse> ): string {
  let errorDescription = response.data?.error_description;
  if ( !errorDescription && response.problem === "NETWORK_ERROR" ) {
    errorDescription = i18next.t( "You-need-an-Internet-connection-to-do-that" );
  }
  if ( errorDescription ) return errorDescription;
  logger.error( "Indescribable error response", JSON.stringify( response ) );
  return i18next.t( "Something-went-wrong" );
}

interface UsersEditResponse extends RailsApiResponse {
  id: number;
  login: string;
  name?: string;
  created_at?: string;
  // When the user agreed to the terms; null until they do
  pi_consent_at?: string | null;
}

interface UserDetails {
  accessToken: string;
  username: string;
  userId: number;
  createdAt?: string;
  piConsentAt?: string | null;
  // The Date header of the response that carried createdAt
  serverDate?: string;
}

async function afterVerifyCredentials(
  tokenResponse: ApiResponse<OauthTokenResponse>,
  apiClient: ApisauceInstance,
): Promise<UserDetails | null> {
  if ( !tokenResponse.ok ) {
    showErrorAlert( errorDescriptionFromResponse( tokenResponse ) );
    return null;
  }

  // Upgrade to the access token
  const accessToken = tokenResponse.data?.access_token;
  if ( !accessToken ) throw new Error( "Fetched empty OAuth access token" );

  // Next, find the iNat username (since we currently only have the FB/Google email)
  const usersEditResponse = await apiClient.get<UsersEditResponse>(
    "/users/edit.json",
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": getUserAgent( ),
      },
    },
  );

  if ( !usersEditResponse.ok ) {
    showErrorAlert( errorDescriptionFromResponse( usersEditResponse ) );
    if ( usersEditResponse.problem !== "CLIENT_ERROR" ) {
      console.error(
        "verifyCredentials failed when calling /users/edit.json - ",
        usersEditResponse.problem,
        usersEditResponse.status,
      );
    }

    return null;
  }

  const iNatUsername = usersEditResponse.data?.login;
  const iNatID = usersEditResponse.data?.id;

  if ( !iNatUsername ) throw new Error( "Fetch user without a login" );
  if ( !iNatID ) throw new Error( "Fetch user without an id" );

  return {
    accessToken,
    username: iNatUsername,
    userId: iNatID,
    createdAt: usersEditResponse.data?.created_at,
    piConsentAt: usersEditResponse.data?.pi_consent_at,
    serverDate: usersEditResponse.headers?.date,
  };
}

/**
 * Verifies login credentials
 *
 * @param username
 * @param password
 * @return null in case of error, otherwise an object of accessToken,
 *  username (=iNaturalist username)
 */
async function verifyCredentials(
  username: string,
  password: string,
): Promise<UserDetails | null> {
  const formData = {
    format: "json",
    grant_type: "password",
    client_id: Platform.OS === "android"
      ? EnvConfig.ANDROID_OAUTH_CLIENT_ID
      : EnvConfig.IOS_OAUTH_CLIENT_ID,
    client_secret: Platform.OS === "android"
      ? EnvConfig.ANDROID_OAUTH_CLIENT_SECRET
      : EnvConfig.IOS_OAUTH_CLIENT_SECRET,
    password,
    username,
    locale: i18next.language,
  };

  const apiClient = createAPI();

  // This makes sure also any cookies will be deleted too (MOB-589)
  try {
    await apiClient.get( "/logout" );
  } catch ( error ) {
    console.log( "Error logging out:", error.message );
  }

  const tokenResponse = await apiClient.post<OauthTokenResponse>( "/oauth/token", formData );

  return afterVerifyCredentials( tokenResponse, apiClient );
}

export type AuthenticateUserResult =
| {
  success: true;
  observationsCount?: number;
  // Apple/Google sign-in just created the account; never set for password
  // sign-in
  isNewAccount?: boolean;
}
| { success: false };

async function afterAuthenticateUser(
  userDetails: UserDetails | null,
  realm: Realm,
): Promise<AuthenticateUserResult> {
  if ( !userDetails ) {
    return { success: false };
  }

  const { userId, username: remoteUsername, accessToken } = userDetails;
  if ( !userId ) {
    return { success: false };
  }

  // Save authentication details to secure storage
  await setSensitiveItem( USERNAME_KEY, remoteUsername );
  await setSensitiveItem( ACCESS_TOKEN_KEY, accessToken );

  // Save userId to local, encrypted storage
  const currentUser = { id: userId, login: remoteUsername, signedIn: true };

  // try to fetch user data (especially for loading user icon) from userMe
  const apiToken = await getJWT( );
  const options = {
    api_token: apiToken,
  };
  const remoteUser = await fetchUserMe( { }, options );
  const localUser = remoteUser
    ? {
      ...remoteUser,
      signedIn: true,
    }
    : currentUser;

  if ( remoteUser?.locale ) {
    // user locale preference from web should be saved to realm on sign in
    // and we can also update the app language from web
    changeLanguage( remoteUser?.locale );
  }

  if ( remoteUser ) {
    setFirebaseDataCollectionEnabled( !remoteUser.prefers_no_tracking );
  }

  safeRealmWrite( realm, ( ) => {
    realm.create( "User", localUser, UpdateMode.Modified );
  }, "saving current user in AuthenticationService" );
  clearAuthCache( );
  // Flipper resolves flags per user
  syncFeatureFlags( apiToken );
  return {
    success: true,
    observationsCount: remoteUser?.observations_count,
  };
}

/**
 * Authenticates a user and saves authentication details to secure storage, to
 * be used when calling iNat APIs.
 *
 * @param username
 * @param password
 * @returns false in case of authentication error, true otherwise.
 */
const authenticateUser = async (
  username: string,
  password: string,
  realm: Realm,
): Promise<AuthenticateUserResult> => {
  const userDetails = await verifyCredentials( username, password );

  return afterAuthenticateUser( userDetails, realm );
};

async function authenticateUserByAssertion(
  assertionType: "apple" | "google",
  assertion: string,
  realm: Realm,
): Promise<AuthenticateUserResult> {
  const apiClient = createAPI( { Accept: "application/json" } );
  const formData = {
    client_id: Platform.OS === "android"
      ? EnvConfig.ANDROID_OAUTH_CLIENT_ID
      : EnvConfig.IOS_OAUTH_CLIENT_ID,
    client_secret: Platform.OS === "android"
      ? EnvConfig.ANDROID_OAUTH_CLIENT_SECRET
      : EnvConfig.IOS_OAUTH_CLIENT_SECRET,
    locale: i18next.language,
    assertion,
    assertion_type: assertionType,
  };
  const tokenResponse = await apiClient.post<OauthTokenResponse>(
    "/oauth/assertion_token",
    formData,
  );
  const userDetails = await afterVerifyCredentials( tokenResponse, apiClient );
  const result = await afterAuthenticateUser( userDetails, realm );
  if ( !result.success ) return result;
  return {
    ...result,
    isNewAccount: isNewAccount(
      userDetails?.createdAt,
      userDetails?.serverDate,
      userDetails?.piConsentAt,
    ),
  };
}

interface CreateUserResponse {
  errors?: string[];
}

export interface NewUser {
  password: string;
  email: string;
  login: string;
  pi_consent?: boolean;
  data_transfer_consent?: boolean;
  preferred_observation_license?: string;
  preferred_photo_license?: string;
  preferred_sound_license?: string;
}

/**
 * Registers a new user
 *
 * @returns null if successful, otherwise the server's first error message,
 * or undefined if the failed request carried none (e.g. when offline or
 * timed out)
 */
const registerUser = async ( user: NewUser ) => {
  const locales = RNLocalize.getLocales();
  const formData = {
    user: {
      ...user,
      password_confirmation: user.password,
      locale: locales[0].languageCode,
    },
  };

  const api = createAPI();
  const response = await api.post<CreateUserResponse>(
    "/users.json",
    formData,
    { timeout: REGISTER_USER_TIMEOUT_MS },
  );

  if ( !response.ok ) {
    const serverError = response.data?.errors?.[0];
    if ( response.status === 422 && serverError ) {
      logger.info( "registerUser rejected by server:", serverError );
    } else {
      logger.warn(
        "registerUser failed when calling /users.json:",
        response.problem,
        response.status,
      );
    }
    return serverError;
  }

  return null;
};

const isCurrentUser = async ( username: string ): Promise<boolean> => {
  const currentUsername = await getSensitiveItem( USERNAME_KEY );
  return username === currentUsername;
};

const saveUsername = async ( username: string ): Promise<void> => {
  await setSensitiveItem( USERNAME_KEY, username );
};

interface ChangePasswordResponse {
  error?: string;
}

/**
 * Resets user password
 *
 * @param email
 *
 * @returns null if successful, otherwise an error string
 */
const resetPassword = async ( email: string ) => {
  const formData = {
    user: {
      email,
    },
  };

  const api = createAPI( );
  const response = await api.post<ChangePasswordResponse>( "/users/password", formData );

  // this endpoint doesn't exactly exist,
  // so it's expected to get a 404 Not found error back here
  if ( !response.ok ) {
    return response.data?.error;
  }

  return null;
};

/**
 * Check if an email is available for registration
 *
 * @param email
 *
 * @returns boolean if email is available or not, undefined if the response
 * has no answer
 */
const emailAvailable = async ( email: string ): Promise<boolean | undefined> => {
  const apiToken = await getAnonymousJWT( );
  const options = {
    api_token: apiToken,
  };
  const response = await fetchUserEmailAvailable( email, options ) as
    { available?: boolean } | null | undefined;
  return response?.available;
};

export {
  API_HOST,
  authenticateUser,
  authenticateUserByAssertion,
  clearAuthCache,
  deleteAccessToken,
  emailAvailable,
  getAnonymousJWT,
  getJWT,
  hasSavedLoginData,
  isCurrentUser,
  isLoggedIn,
  registerUser,
  resetPassword,
  saveUsername,
  signOut,
};
