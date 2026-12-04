import { Heading5, INatIcon } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import { useTranslation } from "sharedHooks";
import colors from "styles/tailwindColors";

// tells the user their observation is missing photo or sound evidence,location, or date
const MissingDataChip = ( ) => {
  const { t } = useTranslation( );
  return (
    <View
      testID="MatchV2.missingDataChip"
      accessible
      className="flex-row items-center gap-[6px] px-[7px] py-[5px] rounded-[6px]
        border border-warningRed bg-white"
    >
      <INatIcon name="triangle-exclamation" size={11} color={colors.warningRed} />
      <Heading5>{t( "MISSING-DATA" )}</Heading5>
    </View>
  );
};

export default MissingDataChip;
