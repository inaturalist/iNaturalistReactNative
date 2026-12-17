import { NavigationContainerRefContext } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginStackNavigator from "navigation/StackNavigators/LoginStackNavigator";
import NoBottomTabStackNavigator from "navigation/StackNavigators/NoBottomTabStackNavigator";
import OnboardingStackNavigator from "navigation/StackNavigators/OnboardingStackNavigator";
import type { RootStackParamList } from "navigation/types";
import { RealmContext } from "providers/contexts";
import React, { useContext, useEffect, useState } from "react";
import User from "realmModels/User";
import { useOnboardingShown, useOnboardingV2Shown } from "sharedHelpers/installData";
import useCurrentUser from "sharedHooks/useCurrentUser";
import useFeatureFlag from "sharedHooks/useFeatureFlag";
import { FeatureFlag, selectFeatureFlagsSettled } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";

import BottomTabNavigator from "./BottomTabNavigator";
import { hideHeader, preventSwipeToGoBack } from "./navigationOptions";

const { useRealm } = RealmContext;

const Stack = createNativeStackNavigator<RootStackParamList>( );

// DEVELOPERS: do you need to add any screens here? This is the RootStack.
// All the rest of our screens live in:
// NoBottomTabStackNavigator, TabStackNavigator, OnboardingStackNavigator, or LoginStackNavigator

const RootStackNavigator = ( ) => {
  const [onboardingShown] = useOnboardingShown( );
  const [onboardingV2Shown] = useOnboardingV2Shown( );
  const onboardingV2Enabled = useFeatureFlag( FeatureFlag.OnboardingV2Enabled );
  const flagsSettled = useStore( selectFeatureFlagsSettled );
  const realm = useRealm( );
  // Read once so logging in partway through onboarding doesn't remove the
  // steps still to come. Signing out restarts the app, so this stays accurate
  const [signedOutAtLaunch] = useState( ( ) => !User.currentUser( realm ) );
  const currentUser = useCurrentUser( );
  const navigationContainer = useContext( NavigationContainerRefContext );

  // Signed-out installs that finished the old onboarding go through v2 once,
  // since its first step is where people agree to the terms
  const startsOnboardingV2 = onboardingShown
    && flagsSettled
    && onboardingV2Enabled
    && signedOutAtLaunch
    && !onboardingV2Shown;
  // This is for the return-to-onboarding for existing signed-out users. Since it relies
  // on feature flags that can be refetched and change after they make an account, we have
  // to latch it here like we do in the onboarding stack
  const [onboardingV2Started, setOnboardingV2Started] = useState( startsOnboardingV2 );
  useEffect( ( ) => {
    if ( startsOnboardingV2 ) setOnboardingV2Started( true );
  }, [startsOnboardingV2] );
  const needsOnboardingV2 = onboardingV2Started && !onboardingV2Shown;

  const showOnboarding = !onboardingShown || needsOnboardingV2;

  // The first render doesn't wait on flags, so the app is already open by
  // the time this applies. Push onboarding over wherever the person is
  useEffect( ( ) => {
    if ( !needsOnboardingV2 || currentUser || !navigationContainer?.isReady( ) ) return;
    const { routes } = navigationContainer.getRootState( );
    if ( routes.some( route => route.name === "OnboardingStackNavigator" ) ) return;
    navigationContainer.navigate( "OnboardingStackNavigator" );
  }, [needsOnboardingV2, currentUser, navigationContainer] );

  return (
    <Stack.Navigator screenOptions={{ ...hideHeader, ...preventSwipeToGoBack, animation: "none" }}>
      {showOnboarding && (
        <Stack.Screen
          name="OnboardingStackNavigator"
          component={OnboardingStackNavigator}
        />
      )}
      {/*
        Registered even while onboarding is shown so the carousel can exit to
        Login with TabNavigator beneath it
      */}
      <Stack.Screen
        name="TabNavigator"
        component={BottomTabNavigator}
      />

      <Stack.Screen
        name="NoBottomTabStackNavigator"
        component={NoBottomTabStackNavigator}
      />
      <Stack.Screen
        name="LoginStackNavigator"
        component={LoginStackNavigator}
      />
    </Stack.Navigator>
  );
};

export default RootStackNavigator;
