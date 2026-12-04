import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { Button } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import { useTranslation } from "sharedHooks";

import { isIdentified } from "./visibility";

// Opens Taxon Details for the match
const LearnMore = ( ) => {
  const { t } = useTranslation( );
  const { state, actions } = useMatchV2( );
  return (
    <View testID="MatchV2.module.learnMore" className="px-[15px]">
      <Button
        level="neutral"
        className="border border-mediumGray"
        testID="MatchV2.learnMore"
        text={state.kind === "species"
          ? t( "LEARN-MORE-ABOUT-THIS-SPECIES" )
          : t( "LEARN-MORE-ABOUT-THIS-GROUP" )}
        onPress={( ) => actions.openTaxonDetails( )}
        accessibilityHint={t( "Navigates-to-taxon-details" )}
      />
    </View>
  );
};

// MOB-2025
const learnMoreModule: MatchV2Module = {
  key: "learnMore",
  isVisible: state => isIdentified( state ) && !state.isOffline,
  Component: LearnMore,
};

export default learnMoreModule;
