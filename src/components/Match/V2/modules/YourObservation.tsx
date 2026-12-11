/* eslint-disable i18next/no-literal-string */
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { Button } from "components/SharedComponents";
import React from "react";

import ModuleStub from "./ModuleStub";
import { always } from "./visibility";

// A bare Add location button the requirement tests press until MOB-2029
// replaces it
const YourObservationStub = ( ) => {
  const { state, observation, actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="yourObservation">
      {!observation.location && (
        <Button
          level="neutral"
          testID="MatchV2.addLocation"
          text="Add location"
          loading={state.isFetchingLocation}
          disabled={state.isFetchingLocation}
          onPress={actions.addLocation}
        />
      )}
    </ModuleStub>
  );
};

// MOB-2029
const yourObservationModule: MatchV2Module = {
  key: "yourObservation",
  isVisible: always,
  Component: YourObservationStub,
};

export default yourObservationModule;
