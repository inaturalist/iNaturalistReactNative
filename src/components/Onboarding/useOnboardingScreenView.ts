import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";

import { logOnboardingStepView } from "./onboardingAnalytics";
import { useCloseOnboardingReplay } from "./onboardingReplay";
import type { OnboardingStepId } from "./onboardingSteps";

// Logs onboarding_screen_view each time the step becomes visible, including
// when the user comes back to it. Replays aren't logged, so they don't count
// toward the first-run funnel.
const useOnboardingScreenView = ( stepId: OnboardingStepId ) => {
  const isReplay = !!useCloseOnboardingReplay( );
  useFocusEffect(
    useCallback( ( ) => {
      if ( isReplay ) return;
      logOnboardingStepView( stepId );
    }, [isReplay, stepId] ),
  );
};

export default useOnboardingScreenView;
