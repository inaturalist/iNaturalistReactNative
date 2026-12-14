import { useNavigation } from "@react-navigation/native";
import type { LoginStackScreenProps } from "navigation/types";
import React from "react";

import SignUpStepLayout from "./SignUpStepLayout";
import SignUpUsernameForm from "./SignUpUsernameForm";

const TEST_ID = "SignUpUsernameScreen";

type ScreenProps = LoginStackScreenProps<"SignUpUsername">;

// The username screen in the Login stack, outside onboarding, for an account
// Apple or Google sign-in just created
const SignUpUsernameScreen = ( ) => {
  const navigation = useNavigation<ScreenProps["navigation"]>( );

  return (
    <SignUpStepLayout
      backgroundSource={require( "images/background/plants.jpg" )}
      blocksBack
      testID={TEST_ID}
    >
      <SignUpUsernameForm
        onLearnMore={( ) => navigation.navigate( "LearnMore" )}
        // To My Observations, wherever Login was opened from, closing the Login stack
        onSaved={( ) => navigation.navigate(
          "TabNavigator",
          { screen: "ObservationsTab", params: { screen: "ObsList" } },
          { pop: true },
        )}
        testID={TEST_ID}
      />
    </SignUpStepLayout>
  );
};

export default SignUpUsernameScreen;
