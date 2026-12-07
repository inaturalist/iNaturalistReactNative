import { useNavigation } from "@react-navigation/native";
import type { LoginStackScreenProps } from "navigation/types";
import React from "react";

import SignUpEmailForm from "./SignUpEmailForm";
import SignUpStepLayout from "./SignUpStepLayout";

const TEST_ID = "SignUpEmailScreen";

// Sign-up's email screen in the Login stack, outside onboarding. Login is one
// back tap away, so there's no close button, log-in link, or Apple and Google
// buttons (Login has its own).
const SignUpEmailScreen = ( ) => {
  const navigation = useNavigation<LoginStackScreenProps<"SignUp">["navigation"]>( );

  return (
    <SignUpStepLayout
      backgroundSource={require( "images/background/birger-strahl-ksiGE4hMiso-unsplash.jpg" )}
      testID={TEST_ID}
    >
      <SignUpEmailForm
        onAvailable={email => navigation.navigate( "SignUpConfirmation", { user: { email } } )}
        testID={TEST_ID}
      />
    </SignUpStepLayout>
  );
};

export default SignUpEmailScreen;
