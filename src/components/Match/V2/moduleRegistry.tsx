/* eslint-disable i18next/no-literal-string */
// Every Match V2 module, with its real visibility rule and a labeled stub
// until its ticket replaces the Component. Stubs aren't translated: they're
// only reachable behind the match_v2 flag
import { Body3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";

import type { MatchV2Module, ModuleKey } from "./modules";
import type { MatchV2State } from "./types";

interface StubProps {
  moduleKey: ModuleKey;
}

const ModuleStub = ( { moduleKey }: StubProps ) => (
  <View
    testID={`MatchV2.module.${moduleKey}`}
    className="mx-5 p-3 border border-dashed border-darkGrayDisabled rounded-lg"
  >
    <Body3>{moduleKey}</Body3>
  </View>
);

const isIdentified = ( state: MatchV2State ) => (
  state.kind === "species" || state.kind === "higherRank"
);

const stub = (
  moduleKey: ModuleKey,
  isVisible: MatchV2Module["isVisible"],
): MatchV2Module => ( {
  key: moduleKey,
  isVisible,
  Component: ( ) => <ModuleStub moduleKey={moduleKey} />,
} );

const always = ( ) => true;

const MODULES: Record<ModuleKey, MatchV2Module> = {
  // MOB-2016
  photos: stub( "photos", always ),
  // MOB-2017; no ID has no header in the design
  header: stub( "header", state => state.kind !== "noId" ),
  // MOB-2018
  higherRankPrompt: stub( "higherRankPrompt", state => state.kind === "higherRank" ),
  // MOB-2019; hidden in no ID, even when the AI had unconfident matches
  otherMatches: stub(
    "otherMatches",
    state => state.kind !== "noId" && state.otherMatches.length > 0,
  ),
  // MOB-2020
  chooseOwnId: stub( "chooseOwnId", always ),
  // MOB-2021
  noIdTooltip: stub( "noIdTooltip", state => state.kind === "noId" ),
  // MOB-2022
  iconicPicker: stub( "iconicPicker", state => state.kind === "noId" ),
  // MOB-2021
  addMoreMedia: stub( "addMoreMedia", state => state.kind === "noId" ),
  // MOB-2023
  about: stub( "about", state => isIdentified( state ) && !state.isOffline ),
  // MOB-2024
  communityNotes: stub(
    "communityNotes",
    state => state.kind === "species" && !state.isOffline,
  ),
  // MOB-2025
  learnMore: stub( "learnMore", state => isIdentified( state ) && !state.isOffline ),
  // MOB-2026; offline it shows a cached map or hides itself
  whereSeen: stub( "whereSeen", isIdentified ),
  // MOB-2027
  whenSeen: stub( "whenSeen", state => isIdentified( state ) && !state.isOffline ),
  // MOB-2028
  oftenMistaken: stub(
    "oftenMistaken",
    state => state.kind === "species" && !state.isOffline,
  ),
  // MOB-2029
  yourObservation: stub( "yourObservation", always ),
  // MOB-2043
  offlineBanner: stub( "offlineBanner", state => state.isOffline || state.serverFailed ),
};

export default MODULES;
