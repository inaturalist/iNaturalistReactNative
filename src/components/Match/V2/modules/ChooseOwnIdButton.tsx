import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import { Button, INatIcon } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import { useTranslation } from "sharedHooks";
import colors from "styles/tailwindColors";

const ChooseOwnIdButton = ( ) => {
  const { t } = useTranslation( );
  const { state, actions } = useMatchV2( );
  return (
    <Button
      className="mx-[15px]"
      level="neutral-light"
      text={state.kind === "userSelected"
        ? t( "CHOOSE-ANOTHER-ID" )
        : t( "CHOOSE-YOUR-OWN-ID" )}
      accessibilityHint={t( "Opens-search-interface" )}
      icon={(
        // Button puts 8px after the icon; design shows 14px
        <View className="mr-[6px]">
          <INatIcon name="magnifying-glass" size={18} color={colors.darkGray} />
        </View>
      )}
      onPress={actions.openTaxonSearch}
      testID="MatchV2.chooseOwnId"
    />
  );
};

export default ChooseOwnIdButton;
