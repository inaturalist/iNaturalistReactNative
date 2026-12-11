import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";

import { arriveHomeAfterOnboarding } from "./onboardingAnalytics";

const useArriveHomeAfterOnboarding = ( hasObservations: boolean ) => {
  useFocusEffect(
    useCallback( ( ) => {
      arriveHomeAfterOnboarding( hasObservations );
    }, [hasObservations] ),
  );
};

export default useArriveHomeAfterOnboarding;
