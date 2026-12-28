import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";
import { useTranslation } from "sharedHooks";

import MatchTooltip from "./MatchTooltip";

// Disabled while a retry runs, so repeat taps don't start more (MOB-2043)
const OfflineBanner = ( ) => {
  const { t } = useTranslation( );
  const { state, actions } = useMatchV2( );
  return (
    <MatchTooltip
      testID="MatchV2.module.offlineBanner"
      variant="offline"
      text={t( "Youre-offline-Photos-and-species-details-will-load-when-youre-back-online" )}
      accessibilityHint={t( "Loads-content-that-requires-an-Internet-connection" )}
      onPress={actions.retry}
      disabled={state.isRetrying}
    />
  );
};

const offlineBannerModule: MatchV2Module = {
  key: "offlineBanner",
  // A retry clears the errors behind the other checks as soon as it starts
  isVisible: ( state, data ) => state.isRetrying
    || state.isOffline
    || state.serverUnreachable
    || data.unreachable,
  Component: OfflineBanner,
};

export default offlineBannerModule;
