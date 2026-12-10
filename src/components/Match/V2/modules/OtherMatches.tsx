import calculateConfidence from "components/Match/calculateConfidence";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { Button } from "components/SharedComponents";
import React from "react";

import ModuleStub from "./ModuleStub";

// Bare buttons the requirement tests press until MOB-2019 replaces it
const OtherMatchesStub = ( ) => {
  const { state, actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="otherMatches">
      {state.otherMatches.map( suggestion => {
        const { id, name } = suggestion.taxon;
        if ( id === undefined ) return null;
        return (
          <Button
            key={id}
            level="neutral"
            testID={`MatchV2.alternative.${id}`}
            text={`${name} ${calculateConfidence( suggestion )}%`}
            onPress={( ) => actions.chooseAlternative( id )}
          />
        );
      } )}
    </ModuleStub>
  );
};

// MOB-2019; hidden in no ID, even when the AI had unconfident matches
const otherMatchesModule: MatchV2Module = {
  key: "otherMatches",
  isVisible: state => state.kind !== "noId" && state.otherMatches.length > 0,
  Component: OtherMatchesStub,
};

export default otherMatchesModule;
