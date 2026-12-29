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

import ConservationStatusChip, {
  getConservationStatus,
  showsStatusRow,
} from "./ConservationStatusChip";
import HeaderChips from "./HeaderChips";
import IconicTaxonChip, { getIconicTaxonChipGroup } from "./IconicTaxonChip";
import NewChip, { showsNewChip } from "./NewChip";

const Header = ( ) => {
  const { t } = useTranslation( );
  const { state, data, actions } = useMatchV2( );
  const { kind, match } = state;
  // With no ID, the header names the group picked in the picker (MOB-2022).
  // It's read here rather than set as state.taxon, which would fetch details
  // and chips for it as if it were the match
  const taxon = kind === "noId"
    ? state.selectedIconicTaxon
    : state.taxon;
  const showsEdit = kind === "userSelected" || ( kind === "noId" && !!taxon );
  const iconicTaxonChipGroup = getIconicTaxonChipGroup( state );
  const conservationStatus = data.taxon.status === "success"
    ? getConservationStatus( data.taxon.data )
    : undefined;
  return (
    <View testID="MatchV2.module.header" className="bg-white rounded-t-[20px] p-[15px] gap-[10px]">
      {/* Decide here whether the chip shows: HeaderChips counts its children to
      pick a layout, so a chip that renders null would leave an empty gap */}
      <HeaderChips>
        {iconicTaxonChipGroup && <IconicTaxonChip group={iconicTaxonChipGroup} />}
        {showsNewChip( state, data.hasUserObservedTaxon ) && <NewChip />}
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
          {showsEdit && (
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
      {showsStatusRow( state ) && (
        // the row keeps its height while the taxon loads and when it
        // has no status, so the screen doesn't jump when a chip arrives
        <View testID="MatchV2.statusRow" className="h-[23px] mt-[4px] flex-row">
          {conservationStatus && <ConservationStatusChip status={conservationStatus} />}
        </View>
      )}
    </View>
  );
};

// MOB-2017; no ID has a header only for the missing data chip or a picked
// group (MOB-2022)
const headerModule: MatchV2Module = {
  key: "header",
  isVisible: state => state.kind !== "noId"
    || state.hasMissingData
    || !!state.selectedIconicTaxon,
  Component: Header,
};

export default headerModule;
