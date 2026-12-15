import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub, { KindLine } from "./ModuleStub";

const NoIdTooltipStub = ( ) => (
  <ModuleStub moduleKey="noIdTooltip">
    <KindLine />
  </ModuleStub>
);

// MOB-2021
const noIdTooltipModule: MatchV2Module = {
  key: "noIdTooltip",
  isVisible: state => state.kind === "noId",
  Component: NoIdTooltipStub,
};

export default noIdTooltipModule;
