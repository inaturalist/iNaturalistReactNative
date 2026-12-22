import { createContext, useContext } from "react";

// Provided by OnboardingReplayStackNavigator: closes the replay, returning to
// Settings. Null during first-run onboarding.
export const OnboardingReplayContext = createContext<( ( ) => void ) | null>( null );

export const useCloseOnboardingReplay = ( ) => useContext( OnboardingReplayContext );
