/* eslint-disable i18next/no-literal-string */
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { Button } from "components/SharedComponents";
import React from "react";

import ModuleStub from "./ModuleStub";
import { isIdentified } from "./visibility";

// A bare button the requirement tests press until MOB-2025 replaces it
const LearnMoreStub = ( ) => {
  const { actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="learnMore">
      <Button
        level="primary"
        testID="MatchV2.learnMore"
        text="Learn more"
        onPress={( ) => actions.openTaxonDetails( )}
      />
    </ModuleStub>
  );
};

// MOB-2025
const learnMoreModule: MatchV2Module = {
  key: "learnMore",
  isVisible: state => isIdentified( state ) && !state.isOffline,
  Component: LearnMoreStub,
};

export default learnMoreModule;
