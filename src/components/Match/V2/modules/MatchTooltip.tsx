import classnames from "classnames";
import { Body3, INatIcon } from "components/SharedComponents";
import { Pressable, View } from "components/styledComponents";
import React from "react";
import colors from "styles/tailwindColors";

const VARIANTS = {
  default: {
    className: "bg-lightGreen",
    icon: "inaturalist",
    iconSize: 24,
    iconColor: colors.inatGreen,
  },
  offline: {
    className: "bg-lightGray",
    icon: "offline",
    iconSize: 20,
    iconColor: colors.darkGray,
  },
};

interface Props {
  text: string;
  testID?: string;
  variant?: keyof typeof VARIANTS;
  // Makes the tooltip a button
  onPress?: ( ) => void;
  disabled?: boolean;
  accessibilityHint?: string;
}

const MatchTooltip = ( {
  text,
  testID,
  variant = "default",
  onPress,
  disabled = false,
  accessibilityHint,
}: Props ) => {
  const {
    className, icon, iconSize, iconColor,
  } = VARIANTS[variant];
  const containerClassName = classnames(
    "mx-[15px] flex-row items-center gap-[13px] px-[15px] py-[10px] rounded-[7px]",
    className,
  );
  const content = (
    <>
      <INatIcon name={icon} size={iconSize} color={iconColor} />
      <Body3 className="flex-1">{text}</Body3>
    </>
  );

  if ( onPress ) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        className={classnames( containerClassName, { "opacity-50": disabled } )}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View testID={testID} accessible className={containerClassName}>
      {content}
    </View>
  );
};

export default MatchTooltip;
