import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";
import { isIdentified } from "./visibility";

const WhenSeenStub = ( ) => <ModuleStub moduleKey="whenSeen" />;

// MOB-2027
const whenSeenModule: MatchV2Module = {
  key: "whenSeen",
  isVisible: state => isIdentified( state ) && !state.isOffline,
  Component: WhenSeenStub,
};

export default whenSeenModule;
