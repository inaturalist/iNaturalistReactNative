import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";

const HigherRankPromptStub = ( ) => <ModuleStub moduleKey="higherRankPrompt" />;

// MOB-2018
const higherRankPromptModule: MatchV2Module = {
  key: "higherRankPrompt",
  isVisible: state => state.kind === "higherRank",
  Component: HigherRankPromptStub,
};

export default higherRankPromptModule;
