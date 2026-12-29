import classnames from "classnames";
import INatIcon from "components/SharedComponents/INatIcon";
import Heading5 from "components/SharedComponents/Typography/Heading5";
import { View } from "components/styledComponents";
import React from "react";
import colors from "styles/tailwindColors";

export type ChipVariant = "dark" | "warning" | "neutral" | "success";

interface VariantStyle {
  container: string;
  text?: string;
  iconColor: string;
}

// Figma draws borders inside the padding, but React Native adds them outside,
// so the outlined chips take 1px off their padding to stay the design's size.
// The right padding is 2px less than the left because Heading5's tracking-[2px]
// also adds space after the last letter; change the two together
const FILLED_PADDING = "pl-[7px] pr-[5px] py-[5px]";
const OUTLINED_PADDING = "pl-[6px] pr-[4px] py-[4px] border";

const VARIANT_STYLES: Record<ChipVariant, VariantStyle> = {
  dark: {
    container: classnames( "bg-darkGray", FILLED_PADDING ),
    text: "text-white",
    iconColor: colors.white,
  },
  warning: {
    container: classnames( "bg-white border-warningRed", OUTLINED_PADDING ),
    iconColor: colors.warningRed,
  },
  neutral: {
    container: classnames( "bg-white border-lightGray", OUTLINED_PADDING ),
    iconColor: colors.darkGray,
  },
  success: {
    container: classnames( "bg-white border-inatGreen", OUTLINED_PADDING ),
    iconColor: colors.inatGreen,
  },
};

interface Props {
  text: string;
  variant: ChipVariant;
  // An INatIcon glyph before the text, colored to match the variant
  icon?: string;
  iconSize?: number;
  testID?: string;
}

const Chip = ( {
  text,
  variant,
  icon,
  iconSize = 11,
  testID,
}: Props ) => {
  const style = VARIANT_STYLES[variant];
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={text}
      className={classnames(
        "flex-row items-center gap-[6px] rounded-[6px]",
        style.container,
      )}
    >
      {icon && <INatIcon name={icon} size={iconSize} color={style.iconColor} />}
      <Heading5 className={style.text}>{text}</Heading5>
    </View>
  );
};

export default Chip;
