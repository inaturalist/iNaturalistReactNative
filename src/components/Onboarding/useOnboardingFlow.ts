import {
  CommonActions, useFocusEffect, useNavigation, useRoute,
} from "@react-navigation/native";
import type { OnboardingStackScreenProps } from "navigation/types";
import { useCallback } from "react";
import { BackHandler } from "react-native";
import { useOnboardingShown, useOnboardingV2Shown } from "sharedHelpers/installData";

import { leaveOnboardingRun } from "./onboardingAnalytics";
import { showLocationStep } from "./onboardingNavigation";
import { useCloseOnboardingReplay } from "./onboardingReplay";
import type { OnboardingStepId } from "./onboardingSteps";
import {
  getNextStepId, getStepBlocksBack, isLastDemoStep, isOnboardingStepId,
} from "./onboardingSteps";

const useOnboardingFlow = ( ) => {
  const navigation = useNavigation<OnboardingStackScreenProps<OnboardingStepId>["navigation"]>( );
  const { name } = useRoute( );
  const [, setOnboardingShown] = useOnboardingShown( );
  const [, setOnboardingV2Shown] = useOnboardingV2Shown( );
  const closeReplay = useCloseOnboardingReplay( );

  if ( !isOnboardingStepId( name ) ) {
    throw new Error( `useOnboardingFlow used outside an onboarding step: ${name}` );
  }
  const stepId: OnboardingStepId = name;
  const blocksBack = getStepBlocksBack( stepId );

  // Back on the first step closes the app, even on a step that blocks back.
  // Onboarding pushed over the app after launch has screens beneath it, so
  // close the app explicitly rather than uncover them. Back on a replay's
  // first step closes the replay instead.
  useFocusEffect(
    useCallback( ( ) => {
      const backHandler = BackHandler.addEventListener( "hardwareBackPress", ( ) => {
        if ( navigation.getState( ).index > 0 ) return blocksBack;
        if ( closeReplay ) {
          closeReplay( );
          return true;
        }
        if ( !navigation.canGoBack( ) ) return false;
        BackHandler.exitApp( );
        return true;
      } );
      return ( ) => backHandler.remove( );
    }, [blocksBack, closeReplay, navigation] ),
  );

  const finishOnboarding = ( ) => {
    leaveOnboardingRun( );
    // Name the destination explicitly rather than relying on
    // RootStackNavigator falling back to its first registered screen once
    // onboardingShown unregisters the onboarding stack
    navigation.getParent( )?.dispatch(
      CommonActions.reset( {
        index: 0,
        routes: [{ name: "TabNavigator" }],
      } ),
    );
    setOnboardingShown( true );
    setOnboardingV2Shown( true );
  };

  const proceedToNext = ( ) => {
    const nextStepId = getNextStepId( stepId );
    if ( closeReplay && isLastDemoStep( stepId ) ) {
      closeReplay( );
    } else if ( !nextStepId ) {
      finishOnboarding( );
    } else if ( nextStepId === "signup_credentials" ) {
      throw new Error( `${stepId} must navigate to signup_credentials itself, with the email` );
    } else {
      navigation.navigate( nextStepId );
    }
  };

  // Opens Login on top of the step, so closing Login goes back to it
  const logIn = ( ) => {
    navigation.navigate( "LoginStackNavigator", {
      screen: "Login",
      params: { fromOnboarding: true },
    } );
  };

  // Signed in from a step (e.g. with Apple or Google), so skip ahead to the
  // location permission step
  const signedIn = ( ) => showLocationStep( navigation );

  // Opens the sign-up Learn More screen on top of the step
  const learnMore = ( ) => {
    navigation.navigate( "LoginStackNavigator", { screen: "LearnMore" } );
  };

  return {
    learnMore,
    logIn,
    proceedToNext,
    signedIn,
    stepId,
  };
};

export default useOnboardingFlow;
