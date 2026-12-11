import { logEvent } from "@react-native-firebase/analytics";
import {
  arriveHomeAfterOnboarding,
  leaveOnboardingRun,
  logExitSheetAnswer,
  logOnboardingLogin,
  startOnboardingRun,
} from "components/Onboarding/onboardingAnalytics";

const mockLogEvent = logEvent as jest.Mock;

const loggedEvents = ( ) => mockLogEvent.mock.calls.map(
  ( [, eventName, params] ) => [eventName, params],
);

describe( "onboardingAnalytics", ( ) => {
  beforeEach( ( ) => {
    startOnboardingRun( "onboarding_v2" );
    mockLogEvent.mockClear( );
  } );

  it(
    "completes the run on the first arrival at an empty My Observations, and only then",
    ( ) => {
      leaveOnboardingRun( );
      arriveHomeAfterOnboarding( false );
      arriveHomeAfterOnboarding( false );
      expect( loggedEvents( ) ).toEqual( [
        ["onboarding_screen_view", { screen_id: "home_first_obs", position: 12 }],
        ["onboarding_finish", { outcome: "completed", last_screen_id: "home_first_obs" }],
      ] );
    },
  );

  it(
    "logs nothing on arriving at a My Observations with observations, or on any arrival after",
    ( ) => {
      leaveOnboardingRun( );
      arriveHomeAfterOnboarding( true );
      arriveHomeAfterOnboarding( false );
      expect( loggedEvents( ) ).toEqual( [] );
    },
  );

  it( "finishes a run as dismissed at the first exit, and never again", ( ) => {
    logExitSheetAnswer( "community_id", "demo", "exit" );
    logExitSheetAnswer( "signup_email", "signup", "exit" );
    leaveOnboardingRun( );
    arriveHomeAfterOnboarding( false );
    expect( loggedEvents( ) ).toEqual( [
      ["onboarding_dialog_result", { dialog: "demo", choice: "exit" }],
      ["onboarding_finish", { outcome: "dismissed", last_screen_id: "community_id" }],
      ["onboarding_dialog_result", { dialog: "signup", choice: "exit" }],
      ["onboarding_screen_view", { screen_id: "home_first_obs", position: 12 }],
    ] );
  } );

  it( "starts each run unfinished", ( ) => {
    logExitSheetAnswer( "impact", "demo", "exit" );
    startOnboardingRun( "onboarding_v2" );
    mockLogEvent.mockClear( );
    logExitSheetAnswer( "obs_story", "demo", "exit" );
    expect( loggedEvents( ) ).toContainEqual(
      ["onboarding_finish", { outcome: "dismissed", last_screen_id: "obs_story" }],
    );
  } );

  it( "logs login only while the run is under way", ( ) => {
    logOnboardingLogin( "google" );
    leaveOnboardingRun( );
    logOnboardingLogin( "email" );
    expect( loggedEvents( ) ).toEqual( [["login", { method: "google" }]] );
  } );
} );
