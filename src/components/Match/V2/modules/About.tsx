import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";
import { isIdentified } from "./visibility";

const AboutStub = ( ) => <ModuleStub moduleKey="about" />;

// MOB-2023
const aboutModule: MatchV2Module = {
  key: "about",
  isVisible: state => isIdentified( state ) && !state.isOffline,
  Component: AboutStub,
};

export default aboutModule;
