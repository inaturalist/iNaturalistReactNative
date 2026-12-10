import calculateConfidence from "components/Match/calculateConfidence";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import {
  Body1,
  Body4,
  DisplayTaxonName,
  Heading2,
  INatIconButton,
  Subheading1,
} from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import { useTranslation } from "sharedHooks";

import HeaderChips from "./HeaderChips";
import IconicTaxonChip, { getIconicTaxonChipGroup } from "./IconicTaxonChip";

const Header = ( ) => {
  const { t } = useTranslation( );
  const { state, actions } = useMatchV2( );
  const { kind, match, taxon } = state;
  const iconicTaxonChipGroup = getIconicTaxonChipGroup( state );
  return (
    <View testID="MatchV2.module.header" className="bg-white rounded-t-[20px] p-[15px] gap-[10px]">
      {/* Decide here whether the chip shows: HeaderChips counts its children to
      pick a layout, so a chip that renders null would leave an empty gap */}
      <HeaderChips>
        {iconicTaxonChipGroup && <IconicTaxonChip group={iconicTaxonChipGroup} />}
      </HeaderChips>
      {taxon && (
        <View className="flex-row items-center gap-[10px]">
          <View testID={`MatchV2.taxon.${taxon.id}`} className="flex-1">
            <DisplayTaxonName
              taxon={taxon}
              topTextComponent={Heading2}
              bottomTextComponent={Body1}
            />
          </View>
          {kind === "userSelected" && (
            <INatIconButton
              testID="MatchV2.editId"
              icon="pencil"
              size={22}
              accessibilityLabel={t( "Edit" )}
              accessibilityHint={t( "Edits-this-observations-taxon" )}
              onPress={actions.openTaxonSearch}
            />
          )}
          {kind !== "userSelected" && match && (
            // Figma's width, but free to grow for scores like 99.5% and longer
            // translations of "Match"
            <View className="min-w-[59px] items-center gap-[3px]">
              <Subheading1 testID="MatchV2.confidence">
                {t( "X-percent", { count: calculateConfidence( match ) } )}
              </Subheading1>
              <Body4>{t( "Match--label" )}</Body4>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

// MOB-2017; no ID has a header only to show the missing data chip
const headerModule: MatchV2Module = {
  key: "header",
  isVisible: state => state.kind !== "noId" || state.hasMissingData,
  Component: Header,
};

export default headerModule;
