import type { MatchV2Module } from "components/Match/V2/modules";
import { View } from "components/styledComponents";
import React from "react";

import ChooseOwnIdButton from "./ChooseOwnIdButton";
import { showsOtherMatches } from "./visibility";

const ChooseOwnId = ( ) => (
  <View testID="MatchV2.module.chooseOwnId">
    <ChooseOwnIdButton />
  </View>
);

// MOB-2020. For an AI result with other matches, the button is inside that
// section instead
const chooseOwnIdModule: MatchV2Module = {
  key: "chooseOwnId",
  isVisible: state => state.kind === "userSelected"
    || ( !state.isHuman && !showsOtherMatches( state ) ),
  Component: ChooseOwnId,
};

export default chooseOwnIdModule;
