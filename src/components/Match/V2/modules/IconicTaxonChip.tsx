import type { MatchV2State } from "components/Match/V2/types";
import { Heading5, INatIcon } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import {
  ICONIC_TAXA_GROUP,
  iconicTaxaGroupForTaxonName,
  iconicTaxaGroupIcon,
} from "sharedHelpers/iconicTaxaGroupOrder";
import { useTranslation } from "sharedHooks";
import colors from "styles/tailwindColors";

export type IconicTaxonChipGroup = Exclude<ICONIC_TAXA_GROUP, ICONIC_TAXA_GROUP.OTHER>;

// The iconic taxa group to show a chip for, or undefined for no chip. Only an AI
// species-rank match gets one: not a higher rank, the person's own ID, or a
// human, and not when the iconic taxon is unknown
export const getIconicTaxonChipGroup = (
  state: MatchV2State,
): IconicTaxonChipGroup | undefined => {
  const group = iconicTaxaGroupForTaxonName( state.taxon?.iconic_taxon_name );
  const showsChip = state.kind === "species"
    && !state.isHuman
    && group !== ICONIC_TAXA_GROUP.OTHER;
  return showsChip
    ? group
    : undefined;
};

interface Props {
  group: IconicTaxonChipGroup;
}

const IconicTaxonChip = ( { group }: Props ) => {
  const { t } = useTranslation( );
  const labels: Record<IconicTaxonChipGroup, string> = {
    [ICONIC_TAXA_GROUP.PLANTAE]: t( "PLANT" ),
    [ICONIC_TAXA_GROUP.AVES]: t( "BIRD" ),
    [ICONIC_TAXA_GROUP.INSECTA]: t( "INSECT" ),
    [ICONIC_TAXA_GROUP.ARACHNIDA]: t( "ARACHNID" ),
    [ICONIC_TAXA_GROUP.FUNGI]: t( "FUNGUS" ),
    [ICONIC_TAXA_GROUP.MOLLUSCA]: t( "MOLLUSK" ),
    [ICONIC_TAXA_GROUP.MAMMALIA]: t( "MAMMAL" ),
    [ICONIC_TAXA_GROUP.AMPHIBIA]: t( "AMPHIBIAN" ),
    [ICONIC_TAXA_GROUP.REPTILIA]: t( "REPTILE" ),
    [ICONIC_TAXA_GROUP.ACTINOPTERYGII]: t( "FISH" ),
    [ICONIC_TAXA_GROUP.CHROMISTA]: t( "CHROMIST" ),
    [ICONIC_TAXA_GROUP.PROTOZOA]: t( "PROTOZOAN" ),
    [ICONIC_TAXA_GROUP.ANIMALIA]: t( "ANIMAL" ),
  };
  return (
    <View
      testID="MatchV2.iconicTaxonChip"
      accessible
      className="flex-row items-center gap-[6px] px-[7px] py-[5px] rounded-[6px] bg-darkGray"
    >
      <INatIcon name={iconicTaxaGroupIcon( group )} size={13} color={colors.white} />
      <Heading5 className="text-white">{labels[group]}</Heading5>
    </View>
  );
};

export default IconicTaxonChip;
