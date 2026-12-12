import classnames from "classnames";
import INatIcon from "components/SharedComponents/INatIcon";
import Heading5 from "components/SharedComponents/Typography/Heading5";
import { View } from "components/styledComponents";
import React from "react";
import colors from "styles/tailwindColors";

export type ChipVariant = "dark" | "warning" | "neutral";

interface VariantStyle {
  container: string;
  text?: string;
  iconColor: string;
}

const VARIANT_STYLES: Record<ChipVariant, VariantStyle> = {
  dark: {
    container: "bg-darkGray",
    text: "text-white",
    iconColor: colors.white,
  },
  warning: {
    container: "bg-white border border-warningRed",
    iconColor: colors.warningRed,
  },
  neutral: {
    container: "bg-white border border-lightGray",
    iconColor: colors.darkGray,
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
      // The right padding is 2px less than the design's 7px because Heading5's
      // tracking-[2px] also adds space after the last letter. Change the two
      // together
      className={classnames(
        "flex-row items-center gap-[6px] pl-[7px] pr-[5px] py-[5px] rounded-[6px]",
        style.container,
      )}
    >
      {icon && <INatIcon name={icon} size={iconSize} color={style.iconColor} />}
      <Heading5 className={style.text}>{text}</Heading5>
    </View>
  );
};

export default Chip;
