import { useFocusEffect, useNavigation, usePreventRemove } from "@react-navigation/native";
import INatIconButton from "components/SharedComponents/Buttons/INatIconButton";
import {
  Image, LinearGradient, ScrollView, View,
} from "components/styledComponents";
import type { PropsWithChildren, ReactNode } from "react";
import React, { useCallback, useEffect, useState } from "react";
import type { ImageSourcePropType } from "react-native";
import {
  BackHandler, Keyboard, StatusBar, useWindowDimensions,
} from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useTranslation from "sharedHooks/useTranslation";
import colors from "styles/tailwindColors";

// The photo fills the top of the screen at the design's 402×604 proportions,
// darkened by half and fading to black behind the form
const BACKGROUND_ASPECT_RATIO = 604 / 402;
const BACKGROUND_FADE_COLORS = ["rgba(0, 0, 0, 0.5)", "rgba(0, 0, 0, 0.5)", "black"];
const BACKGROUND_FADE_LOCATIONS = [0, 0.335, 0.555];
// Where the design puts the top of the content: 277pt down the 604pt photo
const CONTENT_TOP_FRACTION = 277 / 604;
const HEADER_HEIGHT = 59;
const MIN_CONTENT_TOP_SPACE = 24;
const CONTENT_TOP_SPACER_STYLE = { flexGrow: 1, minHeight: MIN_CONTENT_TOP_SPACE };
const CONTENT_SLIDE_DURATION = 250;

interface Props extends PropsWithChildren {
  backgroundSource: ImageSourcePropType;
  // Hides the back button and disables swiping back and Android back, for a
  // step the user can only leave forward
  blocksBack?: boolean;
  // Pinned to the bottom of the screen, below the scrolling content
  footer?: ReactNode;
  // Disables the back and close buttons, swiping back and Android back, e.g.
  // while an account is being created
  leavingDisabled?: boolean;
  // Shows a close button when set
  onClose?: ( ) => void;
  // Also prefixes the back and close buttons' testIDs
  testID: string;
}

// Frame for the sign-up screens: a dark photo background, a back button, and
// an optional close button
const SignUpStepLayout = ( {
  backgroundSource, blocksBack = false, children, footer, leavingDisabled = false, onClose, testID,
}: Props ) => {
  const { t } = useTranslation( );
  const navigation = useNavigation( );
  const insets = useSafeAreaInsets( );
  const { width } = useWindowDimensions( );
  useEffect( ( ) => {
    navigation.setOptions( { gestureEnabled: !leavingDisabled && !blocksBack } );
  }, [navigation, leavingDisabled, blocksBack] );
  usePreventRemove( leavingDisabled, ( ) => {} );
  // Not usePreventRemove: that would also stop the step's own way forward
  // when it closes the stack the step is in
  useFocusEffect(
    useCallback( ( ) => {
      const backHandler = BackHandler.addEventListener( "hardwareBackPress", ( ) => blocksBack );
      return ( ) => backHandler.remove( );
    }, [blocksBack] ),
  );
  const backgroundHeight = width * BACKGROUND_ASPECT_RATIO;
  const backgroundStyle = { width, height: backgroundHeight };
  // Raised as soon as an input is focused, so the form moves with the keyboard
  // instead of after it. The keyboard can also hide and show again without
  // the input losing focus, e.g. with the Android back button.
  const [formRaised, setFormRaised] = useState( false );
  useEffect( ( ) => {
    const subscriptions = [
      Keyboard.addListener( "keyboardDidShow", ( ) => setFormRaised( true ) ),
      Keyboard.addListener( "keyboardDidHide", ( ) => setFormRaised( false ) ),
    ];
    return ( ) => subscriptions.forEach( subscription => subscription.remove( ) );
  }, [] );
  // Shrinks on short screens so the form stays above the fold, and slides
  // closed while the form is raised so its top stays above the keyboard
  const contentTopSpace = formRaised
    ? MIN_CONTENT_TOP_SPACE
    : Math.max(
      MIN_CONTENT_TOP_SPACE,
      backgroundHeight * CONTENT_TOP_FRACTION - insets.top - HEADER_HEIGHT,
    );
  const contentTopSpacerStyle = useAnimatedStyle( ( ) => ( {
    maxHeight: withTiming( contentTopSpace, { duration: CONTENT_SLIDE_DURATION } ),
  } ), [contentTopSpace] );

  return (
    <View
      className="flex-1 bg-black"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      testID={testID}
    >
      <StatusBar barStyle="light-content" />
      <Image
        source={backgroundSource}
        className="absolute top-0 left-0"
        style={backgroundStyle}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
      <LinearGradient
        colors={BACKGROUND_FADE_COLORS}
        locations={BACKGROUND_FADE_LOCATIONS}
        className="absolute top-0 left-0"
        style={backgroundStyle}
      />
      <View
        className="flex-row justify-between items-center"
        style={{ height: HEADER_HEIGHT }}
      >
        {blocksBack
          ? <View />
          : (
            <INatIconButton
              icon="chevron-left"
              size={22}
              color={colors.white}
              accessibilityLabel={t( "Go-back" )}
              disabled={leavingDisabled}
              onPress={( ) => navigation.goBack( )}
              testID={`${testID}.back`}
            />
          )}
        {onClose && (
          <INatIconButton
            icon="close"
            size={19}
            color={colors.white}
            accessibilityLabel={t( "Close" )}
            accessibilityHint={t( "Asks-whether-to-exit" )}
            disabled={leavingDisabled}
            onPress={onClose}
            testID={`${testID}.close`}
          />
        )}
      </View>
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-[21px] pb-[20px]"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        alwaysBounceVertical={false}
        onFocus={( ) => setFormRaised( true )}
        onBlur={( ) => setFormRaised( false )}
      >
        <Animated.View style={[CONTENT_TOP_SPACER_STYLE, contentTopSpacerStyle]} />
        {children}
      </ScrollView>
      {footer && (
        <View className="items-center px-[21px] pb-[20px]">
          {footer}
        </View>
      )}
    </View>
  );
};

export default SignUpStepLayout;
