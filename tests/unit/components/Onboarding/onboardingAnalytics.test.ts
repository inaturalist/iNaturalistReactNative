import { logEvent } from "@react-native-firebase/analytics";
import {
  leaveOnboardingRun,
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

  it( "logs login only while the run is under way", ( ) => {
    logOnboardingLogin( "google" );
    leaveOnboardingRun( );
    logOnboardingLogin( "email" );
    expect( loggedEvents( ) ).toEqual( [["login", { method: "google" }]] );
  } );
} );
