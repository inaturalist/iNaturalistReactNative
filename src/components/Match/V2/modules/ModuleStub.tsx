// A labeled placeholder for a module whose ticket hasn't replaced it yet.
// Stubs aren't translated: they're only reachable behind the match_v2 flag
import type { ModuleKey } from "components/Match/V2/modules";
import { Body3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import type { PropsWithChildren } from "react";
import React from "react";

interface Props {
  moduleKey: ModuleKey;
}

const ModuleStub = ( { moduleKey, children }: PropsWithChildren<Props> ) => (
  <View
    testID={`MatchV2.module.${moduleKey}`}
    className="mx-5 p-3 gap-2 border border-dashed border-darkGrayDisabled rounded-lg"
  >
    <Body3>{moduleKey}</Body3>
    {children}
  </View>
);

export default ModuleStub;
