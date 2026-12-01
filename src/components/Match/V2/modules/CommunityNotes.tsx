import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";

const CommunityNotesStub = ( ) => <ModuleStub moduleKey="communityNotes" />;

// MOB-2024
const communityNotesModule: MatchV2Module = {
  key: "communityNotes",
  isVisible: state => state.kind === "species" && !state.isOffline,
  Component: CommunityNotesStub,
};

export default communityNotesModule;
