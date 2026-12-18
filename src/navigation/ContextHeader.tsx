import { getHeaderTitle } from "@react-navigation/elements";
import type { NativeStackHeaderProps } from "@react-navigation/native-stack";
import classNames from "classnames";
import { Heading1, Heading4 } from "components/SharedComponents";
import BackButton from "components/SharedComponents/Buttons/BackButton";
import { View } from "components/styledComponents";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dropShadow } from "styles/global";
import colors from "styles/tailwindColors";

// Custom options set by screens that use this header
interface ContextHeaderOptions {
  headerSubtitle?: string;
  alignStart?: boolean;
}

interface Props extends Omit<NativeStackHeaderProps, "options"> {
  options: NativeStackHeaderProps["options"] & ContextHeaderOptions;
}

const ContextHeader = ( {
  navigation, route, options,
}: Props ) => {
  const insets = useSafeAreaInsets();

  const { headerTitle } = options;
  const customTitleComponent = typeof headerTitle === "function";
  const subtitle = options.headerSubtitle;

  const getTitle = () => {
    if ( headerTitle && !customTitleComponent ) {
      return headerTitle;
    }

    if ( options.title ) {
      return options.title;
    }

    return getHeaderTitle( options, route.name );
  };

  const handleBackNavigation = ( ) => {
    if ( navigation.canGoBack( ) ) {
      navigation.goBack( );
    } else {
      navigation.navigate( "TabNavigator", {
        screen: "ObservationsTab",
        params: {
          screen: "ObsList",
        },
      } );
    }
  };

  const renderBackButton = () => {
    const extraPadding = {
      marginStart: 15,
    };

    return (
      <BackButton
        color={colors.darkGray}
        onPress={handleBackNavigation}
        inCustomHeader
        customStyles={extraPadding}
      />
    );
  };

  const backButton = renderBackButton();

  return (
    <View
      className="bg-white"
      style={[
        options.headerStyle,
        options.headerShadowVisible && dropShadow,
        { paddingTop: insets.top },
      ]}
    >
      <View
        className={classNames(
          "w-full",
          "bg-white",
          "pr-[24px]",
          "pt-[6px]",
        )}
      >
        <View
          className={classNames(
            "flex",
            "flex-row",
            "items-start",
            "relative",
            "w-full",
            "pb-[10px]",
            {
              "justify-center": !options?.alignStart,
              "justify-start": options?.alignStart,
            },
          )}
        >
          <View className="pr-1 pt-1.5">
            {backButton}
          </View>
          {customTitleComponent
            ? (
              headerTitle()
            )
            : (
              <View className="w-3/4">
                <Heading1 maxFontSizeMultiplier={1.5} className="mb-3">{getTitle()}</Heading1>
                {subtitle && <Heading4>{subtitle}</Heading4>}
              </View>
            )}
        </View>
      </View>
    </View>
  );
};

export default ContextHeader;
