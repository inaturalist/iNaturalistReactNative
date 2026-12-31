import OnboardingChecklistItem from "components/Onboarding/OnboardingChecklistItem";
import { useOnboardingCompact } from "components/Onboarding/onboardingCompact";
import OnboardingFlexGap from "components/Onboarding/OnboardingFlexGap";
import OnboardingStepLayout from "components/Onboarding/OnboardingStepLayout";
import useOnboardingFlow from "components/Onboarding/useOnboardingFlow";
import useOnboardingScreenView from "components/Onboarding/useOnboardingScreenView";
import Button from "components/SharedComponents/Buttons/Button";
import Body2 from "components/SharedComponents/Typography/Body2";
import Heading1 from "components/SharedComponents/Typography/Heading1";
import { Image, View } from "components/styledComponents";
import LocationIndicatorIcon from "images/svg/location_indicator_onboarding.svg";
import React, { useState } from "react";
import Animated, { Easing, FadeIn } from "react-native-reanimated";
import { log } from "sharedHelpers/logger";
import { requestLocationPermissions } from "sharedHelpers/permissions";
import useTranslation from "sharedHooks/useTranslation";

const logger = log.extend( "LocationExplainerStep" );

const MAP_IMAGE_SIZE = { width: 1344, height: 644 };
const MAP_HEIGHT = 256;
const COMPACT_MAP_HEIGHT = 200;
const MAP_WIDTH = ( MAP_HEIGHT * MAP_IMAGE_SIZE.width ) / MAP_IMAGE_SIZE.height;
const PIN_SIZE = 41;
const PIN_FADE_DURATION = 500;
const BULLET = "\u2022";

// inline style instead of className: Animated.View doesn't pick up
// nativewind 4 classNames
const PIN_STYLE = { position: "absolute", left: "50%" } as const;
const USER_LOCATION_SHADOW = {
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.25,
  shadowRadius: 2,
  elevation: 3,
} as const;

// Offsets from the map's center, so pins stay put however much a narrow
// screen crops the sides
const PINS = [
  { centerOffset: -82.5, top: 113, delay: 0 },
  { centerOffset: -34.5, top: 25, delay: 84 },
  { centerOffset: 46.5, top: 173, delay: 170 },
  { centerOffset: -15.5, top: 189, delay: 240 },
  { centerOffset: 69.5, top: 117, delay: 308 },
  { centerOffset: 14.5, top: 66, delay: 366 },
];

const LocationMap = ( ) => {
  const compact = useOnboardingCompact( );
  const scale = compact
    ? COMPACT_MAP_HEIGHT / MAP_HEIGHT
    : 1;
  const mapHeight = MAP_HEIGHT * scale;
  const pinSize = PIN_SIZE * scale;

  return (
    <View
      className="-mx-[22px] overflow-hidden"
      style={{ height: mapHeight }}
    >
      <Image
        source={require( "images/onboarding/location_map.png" )}
        className="self-center min-w-full"
        style={{ width: MAP_WIDTH * scale, height: mapHeight }}
        accessibilityIgnoresInvertColors
      />
      {PINS.map( ( { centerOffset, top, delay } ) => (
        <Animated.View
          key={`${centerOffset},${top}`}
          entering={FadeIn
            .delay( delay )
            .duration( PIN_FADE_DURATION )
            .easing( Easing.out( Easing.ease ) )}
          style={[
            PIN_STYLE,
            { marginLeft: centerOffset * scale - pinSize / 2, top: top * scale },
          ]}
        >
          <LocationIndicatorIcon width={pinSize} height={pinSize} />
        </Animated.View>
      ) )}
      <View
        className={
          "absolute left-1/2 -ml-[9px] top-1/2 -mt-[9px] h-[17px] w-[17px] rounded-full "
          + "border-[3px] border-white bg-[#007AFF]"
        }
        style={USER_LOCATION_SHADOW}
      />
    </View>
  );
};

const Bullet = ( { text }: { text: string } ) => (
  <View className="flex-row">
    <Body2
      className="w-[22px] text-center"
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      {BULLET}
    </Body2>
    <Body2 className="flex-1">{text}</Body2>
  </View>
);

const LocationExplainerStep = ( ) => {
  const { t } = useTranslation( );
  const { stepId, proceedToNext } = useOnboardingFlow( );
  useOnboardingScreenView( stepId );
  const [requesting, setRequesting] = useState( false );

  const requestLocationAndContinue = async ( ) => {
    setRequesting( true );
    try {
      await requestLocationPermissions( "onboarding" );
    } catch ( requestError ) {
      logger.error( "Location permission request failed", requestError );
    }
    proceedToNext( );
  };

  return (
    <OnboardingStepLayout
      fitsToScreen
      footer={(
        <Button
          level="focus"
          text={t( "CONTINUE" )}
          onPress={requestLocationAndContinue}
          disabled={requesting}
          loading={requesting}
          testID={`Onboarding.${stepId}.next`}
        />
      )}
    >
      <OnboardingFlexGap min={12} max={43} />
      <Heading1 className="mb-3">
        {t( "iNaturalist-helps-you-discover-your-local-nature" )}
      </Heading1>
      <Body2 className="mb-3">{t( "Location-permissions--onboarding" )}</Body2>
      <View className="gap-3 px-[10px]">
        <OnboardingChecklistItem>
          {t( "Help-you-find-species-nearby" )}
        </OnboardingChecklistItem>
        <OnboardingChecklistItem>
          {t( "Quality-data-and-good-identifications" )}
        </OnboardingChecklistItem>
        <OnboardingChecklistItem>
          {t( "Helps-with-science-and-community" )}
        </OnboardingChecklistItem>
      </View>
      <OnboardingFlexGap min={12} max={49} />
      <LocationMap />
      <OnboardingFlexGap min={12} max={41} />
      <Body2>{t( "Just-so-you-know" )}</Body2>
      <Bullet text={t( "We-only-use-this-for-observations-you-upload-to-iNaturalist" )} />
      <Bullet text={t( "We-dont-sell-your-data" )} />
      <Bullet text={t( "You-can-adjust-your-location-privacy-on-every-observation" )} />
    </OnboardingStepLayout>
  );
};

export default LocationExplainerStep;
