import { Body3, INatIcon } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import colors from "styles/tailwindColors";

interface Props {
  text: string;
  testID?: string;
}

const MatchTooltip = ( { text, testID }: Props ) => (
  <View
    testID={testID}
    accessible
    className="mx-[15px] flex-row items-center gap-[13px] px-[15px] py-[10px]
      rounded-[7px] bg-lightGreen"
  >
    <INatIcon name="inaturalist" size={24} color={colors.inatGreen} />
    <Body3 className="flex-1">{text}</Body3>
  </View>
);

export default MatchTooltip;
