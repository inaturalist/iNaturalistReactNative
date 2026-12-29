import { View } from "components/styledComponents";
import type { RefObject } from "react";
import React from "react";
import { ScrollView, StatusBar } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import MatchV2Footer from "./MatchV2Footer";
import MatchV2Modules from "./MatchV2Modules";
import MatchV2TopBar from "./MatchV2TopBar";

interface Props {
  scrollRef?: RefObject<ScrollView | null>;
}

// The photos start right below the status bar, which stays black
const MatchV2Screen = ( { scrollRef }: Props ) => {
  const insets = useSafeAreaInsets( );
  return (
    <View testID="MatchV2.screen" className="flex-1 bg-white">
      <StatusBar barStyle="light-content" backgroundColor="black" />
      <View className="bg-black" style={{ height: insets.top }} />
      <ScrollView ref={scrollRef} testID="MatchV2.scroll">
        <MatchV2Modules />
      </ScrollView>
      <MatchV2TopBar />
      <MatchV2Footer />
    </View>
  );
};

export default MatchV2Screen;
