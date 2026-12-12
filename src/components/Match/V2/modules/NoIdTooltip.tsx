import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import type { MatchV2State } from "components/Match/V2/types";
import React from "react";
import { useTranslation } from "sharedHooks";

import MatchTooltip from "./MatchTooltip";

const NoIdTooltip = ( ) => {
  const { t } = useTranslation( );
  const { state } = useMatchV2( );

  let text = t( "We-werent-able-to-ID-that-but-someone-in-the-iNaturalist-community-likely-can" );
  if ( state.selectedIconicTaxon ) {
    text = t( "Others-can-help-identify-this-from-here" );
  } else if ( state.noIdReason === "soundOnly" ) {
    text = t( "We-cant-ID-sounds-yet-but-someone-in-the-iNaturalist-community-likely-can" );
  }

  return <MatchTooltip testID="MatchV2.module.noIdTooltip" text={text} />;
};

// Hidden while the AI is still answering
// TODO(MOB-2072): show the not-confident message when noIdReason is "notConfident"
const isVisible = ( state: MatchV2State ) => state.kind === "noId"
  && ( state.noIdReason === "soundOnly" || state.noIdReason === "noResults" );

const noIdTooltipModule: MatchV2Module = {
  key: "noIdTooltip",
  isVisible,
  Component: NoIdTooltip,
};

export default noIdTooltipModule;
