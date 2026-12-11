import { useNavigation, useRoute } from "@react-navigation/native";
import type { LoginStackScreenProps } from "navigation/types";
import React, { useState } from "react";

import SignUpCredentialsForm from "./SignUpCredentialsForm";
import SignUpStepLayout from "./SignUpStepLayout";

const TEST_ID = "SignUpCredentialsScreen";

type ScreenProps = LoginStackScreenProps<"SignUpConfirmation">;

// Sign-up's username/password screen in the Login stack, outside onboarding
const SignUpCredentialsScreen = ( ) => {
  const navigation = useNavigation<ScreenProps["navigation"]>( );
  const { params } = useRoute<ScreenProps["route"]>( );
  const [creatingAccount, setCreatingAccount] = useState( false );

  return (
    <SignUpStepLayout
      backgroundSource={require( "images/background/plants.jpg" )}
      leavingDisabled={creatingAccount}
      testID={TEST_ID}
    >
      <SignUpCredentialsForm
        email={params.user.email}
        onLearnMore={( ) => navigation.navigate( "LearnMore" )}
        // To My Observations, wherever Login was opened from, closing the Login stack
        onSignedIn={( ) => navigation.navigate(
          "TabNavigator",
          { screen: "ObservationsTab", params: { screen: "ObsList" } },
          { pop: true },
        )}
        // The account exists, so drop the sign-up screens rather than
        // leaving them under a second Login
        onSignInFailed={( ) => {
          if ( !navigation.isFocused( ) ) return;
          navigation.popTo( "Login" );
        }}
        onCreatingAccountChange={setCreatingAccount}
        testID={TEST_ID}
      />
    </SignUpStepLayout>
  );
};

export default SignUpCredentialsScreen;
