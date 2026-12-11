import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import { View } from "components/styledComponents";
import type { PropsWithChildren } from "react";
import React, { Children } from "react";

import MissingDataChip from "./MissingDataChip";

// The chip row at the top of the header
const HeaderChips = ( { children }: PropsWithChildren ) => {
  const { state } = useMatchV2( );
  const hasLeftChips = Children.toArray( children ).length > 0;
  if ( !hasLeftChips && !state.hasMissingData ) return null;

  if ( !hasLeftChips ) {
    return (
      <View className="flex-row">
        <MissingDataChip />
      </View>
    );
  }

  return (
    <View className="flex-row items-start">
      <View className="flex-1 flex-row flex-wrap gap-2 mr-2">
        {children}
      </View>
      {state.hasMissingData && <MissingDataChip />}
    </View>
  );
};

export default HeaderChips;
