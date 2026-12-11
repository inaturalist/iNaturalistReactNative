import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";

import { logOnboardingStepView } from "./onboardingAnalytics";
import type { OnboardingStepId } from "./onboardingSteps";

// Logs onboarding_screen_view each time the step becomes visible, including
// when the user comes back to it
const useOnboardingScreenView = ( stepId: OnboardingStepId ) => {
  useFocusEffect(
    useCallback( ( ) => {
      logOnboardingStepView( stepId );
    }, [stepId] ),
  );
};

export default useOnboardingScreenView;
