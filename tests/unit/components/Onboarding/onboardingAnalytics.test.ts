import { logEvent } from "@react-native-firebase/analytics";
import {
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
    startOnboardingRun( "new_install" );
    mockLogEvent.mockClear( );
  } );

  it( "starts each run unfinished", ( ) => {
    logExitSheetAnswer( "impact", "demo", "exit" );
    startOnboardingRun( "new_install" );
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
