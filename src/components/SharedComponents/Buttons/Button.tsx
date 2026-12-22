import { tailwindFontBold } from "appConstants/fontFamilies";
import { ActivityIndicator, Heading4, INatIcon } from "components/SharedComponents";
import { Pressable, View } from "components/styledComponents";
import type { ReactElement } from "react";
import React, { useRef, useState } from "react";
import type { AccessibilityRole, GestureResponderEvent, ViewStyle } from "react-native";
import colors from "styles/tailwindColors";
import { twMerge } from "tailwind-merge";

interface ButtonProps {
  accessibilityHint?: string;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  style?: ViewStyle;
  className?: string;
  disabled?: boolean;
  forceDark?: boolean;
  icon?: ReactElement;
  iconPosition?: string;
  level?: string;
  loading?: boolean;
  onPress: ( _event?: GestureResponderEvent ) => void;
  testID?: string;
  text: string;
  dropdown?: boolean;
  maxFontSizeMultiplier?: number;
  debounceTime?: number;
  preventMultipleTaps?: boolean;
}

const setStyles = ( {
  className,
  disabled,
  forceDark,
  isFocus,
  isPrimary,
  isNeutralLight,
  isWarning,
}: {
  className?: string;
  disabled?: boolean;
  forceDark?: boolean;
  isFocus: boolean;
  isPrimary: boolean;
  isNeutralLight: boolean;
  isWarning: boolean;
} ) => {
  const buttonClasses = [
    "max-w-[500px]",
    "active:opacity-75",
    "flex-row",
    "items-center",
    "justify-center",
    "px-[10px]",
    "py-[13px]",
    "rounded-lg",
    tailwindFontBold,
  ];
  const textClasses = [
    "text-center",
    disabled
      ? "text-white/50"
      : "text-white",
  ];

  if ( isWarning ) {
    buttonClasses.push( disabled
      ? "bg-warningRedDisabled"
      : "bg-warningRed" );
  } else if ( isPrimary ) {
    if ( forceDark ) {
      buttonClasses.push( disabled
        ? "bg-mediumGray"
        : "bg-white" );
      textClasses.push( disabled
        ? "text-darkGray/50"
        : "text-darkGray" );
    } else {
      buttonClasses.push( disabled
        ? "bg-darkGrayDisabled"
        : "bg-darkGray" );
      textClasses.push( disabled
        ? "text-white/50"
        : "text-white" );
    }
  } else if ( isFocus ) {
    if ( forceDark ) {
      buttonClasses.push( disabled
        ? "bg-inatGreenDisabledDark"
        : "bg-inatGreen" );
    } else {
      buttonClasses.push( disabled
        ? "bg-inatGreenDisabled"
        : "bg-inatGreen" );
    }
  } else if ( isNeutralLight ) {
    buttonClasses.push( "border bg-white" );
    buttonClasses.push( disabled
      ? "border-lightGray"
      : "border-mediumGray" );
    textClasses.push( disabled
      ? "text-darkGrayDisabled"
      : "text-darkGray" );
  } else {
    buttonClasses.push( "border border-[3px]" );
    buttonClasses.push( disabled
      ? "border-darkGrayDisabled"
      : "border-darkGray bg-white" );
    textClasses.push( disabled
      ? "text-darkGrayDisabled"
      : "text-darkGray" );
  }

  // classnames are resolved with twMerge's "last-wins" so user overrides should go last
  if ( className ) {
    buttonClasses.push( className );
  }

  return { buttonClasses, textClasses };
};

const activityIndicatorColor = ( {
  forceDark, isPrimary, isWarning, isFocus,
}: {
  forceDark?: boolean;
  isPrimary: boolean;
  isWarning: boolean;
  isFocus: boolean;
} ) => {
  if ( isPrimary ) {
    // forceDark primary is a white button, so it needs a dark spinner
    return forceDark
      ? colors.darkGray
      : colors.white;
  }
  if ( isFocus ) {
    return colors.white;
  }
  if ( isWarning ) {
    return colors.white;
  }
  // Default color of ActivityIndicator is primary anyways, but we need to return something
  return colors.darkGray;
};

const Button = ( {
  accessibilityHint,
  accessibilityLabel,
  accessibilityRole,
  style,
  className,
  disabled = false,
  forceDark,
  icon,
  iconPosition = "left",
  level = "neutral",
  loading,
  onPress,
  testID,
  text,
  dropdown,
  maxFontSizeMultiplier = 1.5,
  debounceTime = 300,
  preventMultipleTaps = true,
}: ButtonProps ) => {
  const [isProcessing, setIsProcessing] = useState( false );
  const onPressRef = useRef( onPress );

  onPressRef.current = onPress;

  const isPrimary = level === "primary";
  const isWarning = level === "warning";
  const isFocus = level === "focus";
  const isNeutralLight = level === "neutral-light";
  const isNeutral = !isPrimary && !isWarning && !isFocus && !isNeutralLight;
  const { buttonClasses, textClasses } = setStyles( {
    className,
    disabled,
    forceDark,
    isFocus,
    isPrimary,
    isNeutralLight,
    isWarning,
  } );

  const handlePress = ( event?: GestureResponderEvent ) => {
    if ( !preventMultipleTaps ) {
      return onPressRef.current( event );
    }

    setIsProcessing( true );
    onPressRef.current( event );

    setTimeout( ( ) => {
      setIsProcessing( false );
    }, debounceTime );
    return null;
  };

  const isDisabled = disabled || ( preventMultipleTaps && isProcessing );

  return (
    <Pressable
      style={style}
      onPress={handlePress}
      // twMerge so later classes win conflicts (e.g. level-specific bg-*
      // over a caller bg-*), like class order resolved in nativewind 2
      className={twMerge( ...buttonClasses )}
      disabled={isDisabled}
      testID={testID}
      // has no accessibilityLabel prop because then the button text is read as label
      accessibilityRole={accessibilityRole || "button"}
      accessibilityState={{ disabled: isDisabled }}
      accessibilityHint={accessibilityHint}
      accessibilityLabel={accessibilityLabel}
    >
      {loading && (
        <ActivityIndicator
          size={18}
          className="mr-3 absolute right-0"
          color={!isNeutral
            ? activityIndicatorColor( {
              forceDark, isPrimary, isWarning, isFocus,
            } )
            : undefined}
        />
      )}
      {( icon && iconPosition === "left" ) && (
        <View className="mr-[14px]">
          {icon}
        </View>
      )}
      <Heading4
        className={twMerge( ...textClasses )}
        testID={`${testID || "RNButton"}.text`}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        numberOfLines={3}
      >
        {text}
      </Heading4>
      {( icon && iconPosition === "right" ) && (
        <View className="ml-[14px]">
          {icon}
        </View>
      )}
      {dropdown && (
        <View className="ml-2 mb-1">
          <INatIcon
            name="caret"
            size={10}
          />
        </View>
      )}
    </Pressable>
  );
};

export default Button;
