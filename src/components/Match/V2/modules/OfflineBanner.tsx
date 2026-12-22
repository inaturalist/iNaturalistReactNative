import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";

const OfflineBannerStub = ( ) => <ModuleStub moduleKey="offlineBanner" />;

// MOB-2043
const offlineBannerModule: MatchV2Module = {
  key: "offlineBanner",
  isVisible: ( state, data ) => state.isOffline || state.serverUnreachable || data.unreachable,
  Component: OfflineBannerStub,
};

export default offlineBannerModule;
