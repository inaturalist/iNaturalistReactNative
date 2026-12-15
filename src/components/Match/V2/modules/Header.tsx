import calculateConfidence from "components/Match/calculateConfidence";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { Body3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";

import ModuleStub, { KindLine } from "./ModuleStub";

// Keeps the test IDs the requirement tests read until MOB-2017 replaces it
const HeaderStub = ( ) => {
  const { state } = useMatchV2( );
  const { match, taxon } = state;
  return (
    <ModuleStub moduleKey="header">
      <KindLine />
      {taxon && (
        <View testID={`MatchV2.taxon.${taxon.id}`}>
          <Body3>{taxon.name}</Body3>
          {match && (
            <Body3 testID="MatchV2.confidence">{`${calculateConfidence( match )}%`}</Body3>
          )}
        </View>
      )}
    </ModuleStub>
  );
};

// MOB-2017; no ID has no header in the design
const headerModule: MatchV2Module = {
  key: "header",
  isVisible: state => state.kind !== "noId",
  Component: HeaderStub,
};

export default headerModule;
