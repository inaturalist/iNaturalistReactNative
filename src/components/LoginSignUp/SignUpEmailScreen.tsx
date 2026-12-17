import { useNavigation } from "@react-navigation/native";
import type { LoginStackScreenProps } from "navigation/types";
import React from "react";

import SignUpEmailForm from "./SignUpEmailForm";
import SignUpStepLayout from "./SignUpStepLayout";

const TEST_ID = "SignUpEmailScreen";

// Sign-up's email screen in the Login stack, outside onboarding. Login is one
// back tap away, so there's no close button or log-in link.
const SignUpEmailScreen = ( ) => {
  const navigation = useNavigation<LoginStackScreenProps<"SignUp">["navigation"]>( );

  return (
    <SignUpStepLayout
      backgroundSource={require( "images/background/birger-strahl-ksiGE4hMiso-unsplash.jpg" )}
      testID={TEST_ID}
    >
      <SignUpEmailForm
        onAvailable={email => navigation.navigate( "SignUpConfirmation", { user: { email } } )}
        // A new account picks its username first. Otherwise to My Observations,
        // wherever Login was opened from, closing the Login stack
        onSignedIn={isNewAccount => (
          isNewAccount
            ? navigation.navigate( "SignUpUsername" )
            : navigation.navigate(
              "TabNavigator",
              { screen: "ObservationsTab", params: { screen: "ObsList" } },
              { pop: true },
            )
        )}
        testID={TEST_ID}
      />
    </SignUpStepLayout>
  );
};

export default SignUpEmailScreen;
