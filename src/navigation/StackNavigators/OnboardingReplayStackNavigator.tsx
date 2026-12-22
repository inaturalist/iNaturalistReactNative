import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { OnboardingReplayContext } from "components/Onboarding/onboardingReplay";
import { DEMO_STEPS } from "components/Onboarding/onboardingSteps";
import type { OnboardingReplayStackParamList, RootStackParamList } from "navigation/types";
import React, { useCallback } from "react";

import { STEP_COMPONENTS } from "./OnboardingStackNavigator";

const Stack = createNativeStackNavigator<OnboardingReplayStackParamList>( );

type Props = NativeStackScreenProps<RootStackParamList, "OnboardingReplayStackNavigator">;

// Nothing about onboarding is reset
const OnboardingReplayStackNavigator = ( { navigation }: Props ) => {
  // The tab screens unmount while the replay covers them (see Mortal), so
  // going back would land on My Observations; name Settings instead
  const close = useCallback( ( ) => navigation.navigate(
    "TabNavigator",
    { screen: "MenuTab", params: { screen: "Settings", initial: false } },
    { pop: true },
  ), [navigation] );

  return (
    <OnboardingReplayContext.Provider value={close}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {DEMO_STEPS.map( ( { id } ) => (
          <Stack.Screen
            key={id}
            name={id}
            component={STEP_COMPONENTS[id]}
          />
        ) )}
      </Stack.Navigator>
    </OnboardingReplayContext.Provider>
  );
};

export default OnboardingReplayStackNavigator;
