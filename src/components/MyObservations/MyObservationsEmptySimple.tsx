import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { logFirstObsPromptView } from "components/Onboarding/onboardingAnalytics";
import { AccountCreationCard } from "components/OnboardingModal/PivotCards";
import {
  HeaderUser,
  Heading2,
  ViewWrapper,
} from "components/SharedComponents";
import GradientButton from "components/SharedComponents/Buttons/GradientButton";
import {
  Pressable, View,
} from "components/styledComponents";
import Arrow from "images/svg/curved_arrow_down.svg";
import type { MyObservationsStackScreenProps } from "navigation/types";
import React from "react";
import { I18nManager } from "react-native";
import type { UserPojo } from "realmModels/User";
import { useTranslation } from "sharedHooks";

import LoginBanner from "./LoginBanner";

const MIRRORED = { transform: [{ rotateY: "180deg" }] };

interface Props {
  currentUser: UserPojo | null;
  isConnected: boolean;
  justFinishedSignup: boolean;
}

const MyObservationsEmptySimple = ( { currentUser, isConnected, justFinishedSignup }:
  Props ) => {
  const { t } = useTranslation();
  useFocusEffect( logFirstObsPromptView );
  const navigation = useNavigation<
    MyObservationsStackScreenProps<"MyObservationsResults">["navigation"]
  >( );

  const navToARCamera = ( ) => {
    navigation.navigate( "NoBottomTabStackNavigator", {
      screen: "Camera",
      params: { camera: "AI" },
    } );
  };

  return (
    <>
      <ViewWrapper>
        {!!currentUser && (
          <View className="flex-start ml-[18px] mt-[26px]">
            <HeaderUser user={currentUser} isConnected={isConnected} />
          </View>
        )}
        <LoginBanner
          currentUser={currentUser}
        />
        <View className="grow justify-center mx-[67px]">
          <Pressable accessibilityRole="button" onPress={navToARCamera}>
            <Heading2
              testID="use-iNaturalist-intro-text"
              className="mb-8 text-center"
            >
              {t( "Use-iNaturalist-to-identify-any-living-thing" )}
            </Heading2>
          </Pressable>
          <View className="relative w-[141px] self-center">
            {/* View wrapper for positioning: className on an svg component
              * has no effect with nativewind 4 */}
            <View
              className="absolute right-[-20px] top-[-23px]"
              style={I18nManager.isRTL && MIRRORED}
            >
              <Arrow />
            </View>
            <GradientButton
              accessibilityLabel={t( "Add-observations" )}
              sizeClassName="w-[141px] h-[141px] self-center"
              onPress={navToARCamera}
              iconSize={96}
            />
          </View>
        </View>
      </ViewWrapper>

      <AccountCreationCard
        triggerCondition={
          justFinishedSignup && !!currentUser
        }
      />
    </>
  );
};

export default MyObservationsEmptySimple;
