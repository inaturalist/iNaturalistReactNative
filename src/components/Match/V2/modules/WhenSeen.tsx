import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import ActivityIndicator from "components/SharedComponents/ActivityIndicator";
import Heading3 from "components/SharedComponents/Typography/Heading3";
import { View } from "components/styledComponents";
import React from "react";
import useTranslation from "sharedHooks/useTranslation";

import SeasonalityChart from "./SeasonalityChart";
import { showsSeasonality } from "./visibility";

// A chart of the months the taxon is observed in, everywhere. Shows nothing if
// there are no observations to chart, and keeps a chart that loaded if a retry
// fails
const WhenSeen = ( ) => {
  const { t } = useTranslation( );
  const { data, observation } = useMatchV2( );
  const { monthCounts } = data;
  const counts = monthCounts.data;
  const isLoading = monthCounts.status === "loading";

  if ( !isLoading && !counts?.some( count => count > 0 ) ) return null;

  return (
    <View testID="MatchV2.module.whenSeen" className="px-[15px] gap-[10px]">
      {/* Where it's seen has the heading for both, but it hides without a
          location */}
      {!observation.location && <Heading3>{t( "When-its-seen" )}</Heading3>}
      {counts
        ? <SeasonalityChart counts={counts} />
        : (
          // About the chart's height, so what's below doesn't jump
          <View className="h-[116px] justify-center">
            <ActivityIndicator size={40} />
          </View>
        )}
    </View>
  );
};

// MOB-2027
const whenSeenModule: MatchV2Module = {
  key: "whenSeen",
  isVisible: showsSeasonality,
  Component: WhenSeen,
};

export default whenSeenModule;
