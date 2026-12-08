import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";

const AddMoreMediaStub = ( ) => <ModuleStub moduleKey="addMoreMedia" />;

// MOB-2021
const addMoreMediaModule: MatchV2Module = {
  key: "addMoreMedia",
  isVisible: state => state.kind === "noId",
  Component: AddMoreMediaStub,
};

export default addMoreMediaModule;
