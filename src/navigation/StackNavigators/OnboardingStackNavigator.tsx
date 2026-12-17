import { createNativeStackNavigator } from "@react-navigation/native-stack";
import SignUpCredentialsStep from "components/LoginSignUp/SignUpCredentialsStep";
import SignUpEmailStep from "components/LoginSignUp/SignUpEmailStep";
import SignUpUsernameStep from "components/LoginSignUp/SignUpUsernameStep";
import { startOnboardingRun } from "components/Onboarding/onboardingAnalytics";
import OnboardingCarousel from "components/Onboarding/OnboardingCarousel";
import OnboardingHold from "components/Onboarding/OnboardingHold";
import type { OnboardingStepId } from "components/Onboarding/onboardingSteps";
import { ONBOARDING_STEPS } from "components/Onboarding/onboardingSteps";
import CommunityIdStep from "components/Onboarding/steps/CommunityIdStep";
import ImpactStep from "components/Onboarding/steps/ImpactStep";
import LocationExplainerStep from "components/Onboarding/steps/LocationExplainerStep";
import ObsStoryStep from "components/Onboarding/steps/ObsStoryStep";
import ResearchGradeStep from "components/Onboarding/steps/ResearchGradeStep";
import WelcomeStep from "components/Onboarding/steps/WelcomeStep";
import useOnboardingFlagPending from "components/Onboarding/useOnboardingFlagPending";
import { preventSwipeToGoBack } from "navigation/navigationOptions";
import type { OnboardingStackParamList } from "navigation/types";
import type { ComponentType } from "react";
import React, { useEffect, useState } from "react";
import type { OnboardingV2FlowVersion } from "sharedHelpers/analyticsState";
import { useOnboardingShown } from "sharedHelpers/installData";
import useCurrentUser from "sharedHooks/useCurrentUser";
import useFeatureFlag from "sharedHooks/useFeatureFlag";
import { FeatureFlag } from "stores/createFeatureFlagSlice";

const Stack = createNativeStackNavigator<OnboardingStackParamList>( );

const STEP_COMPONENTS: Record<OnboardingStepId, ComponentType> = {
  welcome: WelcomeStep,
  obs_story: ObsStoryStep,
  community_id: CommunityIdStep,
  research_grade: ResearchGradeStep,
  impact: ImpactStep,
  signup_email: SignUpEmailStep,
  signup_credentials: SignUpCredentialsStep,
  signup_username: SignUpUsernameStep,
  location_explainer: LocationExplainerStep,
};

// Not rendered during the hold: the flag is only its hard-coded default then,
// and the first time it reads on, stepsShown keeps the steps for good and the
// analytics run starts
const OnboardingStack = ( ) => {
  const flagEnabled = useFeatureFlag( FeatureFlag.OnboardingV2Enabled );
  // Signing in re-fetches flags per user, and a failed fetch clears them, so
  // the flag can turn off mid-flow. Once the steps have shown, keep them.
  const [stepsShown, setStepsShown] = useState( flagEnabled );
  useEffect( ( ) => {
    if ( flagEnabled ) setStepsShown( true );
  }, [flagEnabled] );
  const onboardingV2Enabled = flagEnabled || stepsShown;
  const [onboardingShown] = useOnboardingShown( );
  const [flowVersion] = useState<OnboardingV2FlowVersion>( ( ) => (
    onboardingShown
      ? "onboarding_v2_existing"
      : "onboarding_v2"
  ) );
  useEffect( ( ) => {
    if ( onboardingV2Enabled ) startOnboardingRun( flowVersion );
  }, [onboardingV2Enabled, flowVersion] );
  const currentUser = useCurrentUser( );
  // A user who signed in during onboarding but quit before finishing it
  // resumes at the location step. Only read on mount, so signing in
  // mid-flow doesn't move the user.
  const initialRouteName = onboardingV2Enabled && currentUser
    ? "location_explainer"
    : undefined;

  return (
    <Stack.Navigator
      // The flag can still arrive after the hold gave up waiting, so remount
      // to read initialRouteName again once the steps exist
      key={onboardingV2Enabled
        ? "steps"
        : "carousel"}
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false }}
    >
      {onboardingV2Enabled
        ? ONBOARDING_STEPS.map( ( { id, blocksBack } ) => (
          <Stack.Screen
            key={id}
            name={id}
            component={STEP_COMPONENTS[id]}
            options={blocksBack
              ? preventSwipeToGoBack
              : undefined}
          />
        ) )
        : (
          <Stack.Screen
            name="Onboarding"
            component={OnboardingCarousel}
          />
        )}
    </Stack.Navigator>
  );
};

const OnboardingStackNavigator = ( ) => {
  const [onboardingShown] = useOnboardingShown( );
  const flagPending = useOnboardingFlagPending( );

  // A first launch holds until the flag says which onboarding to open on
  if ( !onboardingShown && flagPending ) return <OnboardingHold />;

  return <OnboardingStack />;
};

export default OnboardingStackNavigator;
