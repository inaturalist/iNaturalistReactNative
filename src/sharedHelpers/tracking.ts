import {
  getAnalytics,
  logEvent,
  logScreenView,
  setAnalyticsCollectionEnabled,
  setUserProperties,
} from "@react-native-firebase/analytics";
import { getPerformance } from "@react-native-firebase/perf";
import type { AnalyticsEventName, AnalyticsEvents } from "sharedHelpers/analyticsEvents";
import {
  getInstallID,
  getOnboardingCohort,
  getOnboardingFlowVersion,
} from "sharedHelpers/installData";
import { log } from "sharedHelpers/logger";

const logger = log.extend( "tracking.ts" );

export const logFirebaseEvent = <EventName extends AnalyticsEventName>(
  eventName: EventName,
  parameters: AnalyticsEvents[EventName],
) => {
  try {
    const analytics = getAnalytics();
    // Widened to string so Firebase's custom-event overload applies; its typed
    // overloads for built-in names (purchase, view_item_list) reject our params.
    // AnalyticsEvents is the type the app checks against.
    const name: string = eventName;
    logEvent( analytics, name, parameters );
  } catch ( error ) {
    logger.error( "Error logging firebase event", JSON.stringify( error ) );
  }
};

// Firebase attaches user properties to every later event, and setting them
// again is harmless
export const syncFirebaseUserProperties = ( ) => {
  try {
    setUserProperties( getAnalytics( ), {
      installation_id: getInstallID( ),
      flow_version: getOnboardingFlowVersion( ),
      onboarding_cohort: getOnboardingCohort( ) ?? null,
    } ).catch( error => {
      logger.error( "Error setting firebase user properties", JSON.stringify( error ) );
    } );
  } catch ( error ) {
    logger.error( "Error setting firebase user properties", JSON.stringify( error ) );
  }
};

export const setFirebaseDataCollectionEnabled = async ( enabled: boolean ) => {
  try {
    await setAnalyticsCollectionEnabled( getAnalytics(), enabled );
    // This looks unusual but is actually the preferred solution
    // https://github.com/invertase/react-native-firebase/blob/81a0f1910955a0295b6b308d5c08c17af0384b04/packages/perf/lib/index.d.ts#L459
    getPerformance().dataCollectionEnabled = enabled;
    if ( enabled ) syncFirebaseUserProperties( );
  } catch ( error ) {
    logger.error( "Error setting firebase data collection", JSON.stringify( error ) );
  }
};

export const logFirebaseScreenView = (
  screenName: string,
) => {
  try {
    const analytics = getAnalytics();
    logScreenView( analytics, {
      screen_name: screenName,
      // Firebase automatically reports screen_class, the native class e.g., MainActivity.java.
      // In a pure RN app, this could be misleading so we _explicitly_ override this with "NA"
      screen_class: "NA",
    } );
  } catch ( error ) {
    logger.error( "Error logging firebase screen view", JSON.stringify( error ) );
  }
};
