import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";
import { always } from "./visibility";

const ChooseOwnIdStub = ( ) => <ModuleStub moduleKey="chooseOwnId" />;

// MOB-2020
const chooseOwnIdModule: MatchV2Module = {
  key: "chooseOwnId",
  isVisible: always,
  Component: ChooseOwnIdStub,
};

export default chooseOwnIdModule;
