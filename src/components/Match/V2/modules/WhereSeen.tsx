import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";
import { isIdentified } from "./visibility";

const WhereSeenStub = ( ) => <ModuleStub moduleKey="whereSeen" />;

// MOB-2026; offline it shows a cached map or hides itself
const whereSeenModule: MatchV2Module = {
  key: "whereSeen",
  isVisible: isIdentified,
  Component: WhereSeenStub,
};

export default whereSeenModule;
