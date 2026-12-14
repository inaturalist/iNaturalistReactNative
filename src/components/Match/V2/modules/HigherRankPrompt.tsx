import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { Button, INatIcon } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import { useTranslation } from "sharedHooks";
import colors from "styles/tailwindColors";

import MatchTooltip from "./MatchTooltip";

const HigherRankPrompt = ( ) => {
  const { t } = useTranslation( );
  const { actions } = useMatchV2( );
  return (
    <View testID="MatchV2.module.higherRankPrompt" className="gap-[15px]">
      <MatchTooltip
        text={t( "We-know-its-in-this-group-but-not-which-species-Adding-more-photos-can-help" )}
      />
      <Button
        className="mx-[15px]"
        level="primary"
        text={t( "ADD-MORE-MEDIA" )}
        accessibilityHint={t( "Shows-options-for-adding-photos-or-sounds" )}
        icon={(
          // Button puts 8px after the icon; design shows 14px
          <View className="mr-[6px]">
            <INatIcon name="plus" size={18} color={colors.white} />
          </View>
        )}
        onPress={actions.addMedia}
        testID="MatchV2.higherRankPrompt.addMoreMedia"
      />
    </View>
  );
};

const higherRankPromptModule: MatchV2Module = {
  key: "higherRankPrompt",
  isVisible: state => state.kind === "higherRank",
  Component: HigherRankPrompt,
};

export default higherRankPromptModule;
