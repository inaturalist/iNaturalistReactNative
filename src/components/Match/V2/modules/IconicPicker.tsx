import IconicSuggestionsScroll from "components/Match/IconicSuggestions/IconicSuggestionsScroll";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";

// V1's picker until MOB-2022 replaces it
const IconicPickerStub = ( ) => {
  const { state, actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="iconicPicker">
      {!state.isLoading && (
        <IconicSuggestionsScroll
          iconicTaxonChosen={state.selectedIconicTaxon}
          onIconicTaxonChosen={actions.selectIconicTaxon}
        />
      )}
    </ModuleStub>
  );
};

// MOB-2022
const iconicPickerModule: MatchV2Module = {
  key: "iconicPicker",
  isVisible: state => state.kind === "noId",
  Component: IconicPickerStub,
};

export default iconicPickerModule;
