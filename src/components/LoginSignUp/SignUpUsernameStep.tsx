import { useNavigation } from "@react-navigation/native";
import { getStepBlocksBack } from "components/Onboarding/onboardingSteps";
import useOnboardingFlow from "components/Onboarding/useOnboardingFlow";
import useOnboardingScreenView from "components/Onboarding/useOnboardingScreenView";
import type { OnboardingStackScreenProps } from "navigation/types";
import React from "react";

import SignUpStepLayout from "./SignUpStepLayout";
import SignUpUsernameForm from "./SignUpUsernameForm";

const TEST_ID = "Onboarding.signup_username";

type ScreenProps = OnboardingStackScreenProps<"signup_username">;

// The username step during onboarding, for an account Apple or Google sign-in
// just created
const SignUpUsernameStep = ( ) => {
  const navigation = useNavigation<ScreenProps["navigation"]>( );
  const { stepId, signedIn } = useOnboardingFlow( );
  useOnboardingScreenView( stepId );

  return (
    <SignUpStepLayout
      backgroundSource={require( "images/background/plants.jpg" )}
      blocksBack={getStepBlocksBack( stepId )}
      testID={TEST_ID}
    >
      <SignUpUsernameForm
        onLearnMore={( ) => navigation.navigate( "LoginStackNavigator", {
          screen: "LearnMore",
        } )}
        onSaved={signedIn}
        testID={TEST_ID}
      />
    </SignUpStepLayout>
  );
};

export default SignUpUsernameStep;
