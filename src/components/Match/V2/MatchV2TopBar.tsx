/* eslint-disable i18next/no-literal-string */
import { Button } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useMatchV2 } from "./MatchV2Context";

// Floats over the photos, just below the status bar, and stays put while the
// modules scroll. A bare Edit button until MOB-2015 adds back and edit
const MatchV2TopBar = ( ) => {
  const insets = useSafeAreaInsets( );
  const { actions } = useMatchV2( );
  return (
    <View
      testID="MatchV2.topBar"
      pointerEvents="box-none"
      className="absolute left-0 right-0 h-[60px] flex-row justify-end px-4"
      style={{ top: insets.top }}
    >
      <Button
        level="neutral"
        testID="MatchV2.edit"
        text="Edit"
        onPress={actions.editObservation}
      />
    </View>
  );
};

export default MatchV2TopBar;
