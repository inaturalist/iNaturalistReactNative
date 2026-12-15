import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";

const OftenMistakenStub = ( ) => <ModuleStub moduleKey="oftenMistaken" />;

// MOB-2028
const oftenMistakenModule: MatchV2Module = {
  key: "oftenMistaken",
  isVisible: state => state.kind === "species" && !state.isOffline,
  Component: OftenMistakenStub,
};

export default oftenMistakenModule;
