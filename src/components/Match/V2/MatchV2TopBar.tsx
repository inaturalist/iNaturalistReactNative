import { View } from "components/styledComponents";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Floats over the photos, just below the status bar, and stays put while the
// modules scroll. Empty until MOB-2015 adds back and edit
const MatchV2TopBar = ( ) => {
  const insets = useSafeAreaInsets( );
  return (
    <View
      testID="MatchV2.topBar"
      pointerEvents="box-none"
      className="absolute left-0 right-0 h-[60px]"
      style={{ top: insets.top }}
    />
  );
};

export default MatchV2TopBar;
