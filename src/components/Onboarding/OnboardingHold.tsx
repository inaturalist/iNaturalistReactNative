import { INatIcon } from "components/SharedComponents";
import { ImageBackground } from "components/styledComponents";
import React from "react";
import { StatusBar } from "react-native";
import colors from "styles/tailwindColors";

interface Props {
  testID?: string;
}

// Looks like the iOS launch screen, so waiting here reads as the app still opening
const OnboardingHold = ( { testID = "OnboardingHold" }: Props ) => (
  <ImageBackground
    source={require( "images/background/daniel-olah-YNUFtf4qyh0-unsplash.jpg" )}
    className="flex-1 items-center justify-center bg-black"
    testID={testID}
  >
    <StatusBar barStyle="light-content" />
    <INatIcon
      name="inaturalist"
      size={130}
      color={colors.white}
    />
  </ImageBackground>
);

export default OnboardingHold;
