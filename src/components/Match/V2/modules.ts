import type { ComponentType } from "react";

import type { MatchKind, MatchV2Data, MatchV2State } from "./types";

// The modules in Match V2's scrolling list. The top bar (MOB-2015) and the
// footer (MOB-2030) sit outside the scroll, so they aren't modules
export type ModuleKey =
  | "photos"
  | "header"
  | "higherRankPrompt"
  | "otherMatches"
  | "chooseOwnId"
  | "noIdTooltip"
  | "iconicPicker"
  | "addMoreMedia"
  | "about"
  | "communityNotes"
  | "learnMore"
  | "whereSeen"
  | "whenSeen"
  | "oftenMistaken"
  | "yourObservation"
  | "offlineBanner";

export interface MatchV2Module {
  key: ModuleKey;
  // The module list skips a module whose isVisible is false
  isVisible: ( state: MatchV2State, data: MatchV2Data ) => boolean;
  // Reads everything it needs from useMatchV2, so it takes no props
  Component: ComponentType;
}

// Each layout's order in the Match V2 design, without Your observation and
// the offline banner, which getModuleOrder places. Not final: whether species
// shows Choose your own ID and which comes first in userSelected (MOB-2020),
// and who owns Add more media in no ID (MOB-2021)
const DESIGN_ORDER: Record<MatchKind, ModuleKey[]> = {
  species: [
    "photos",
    "header",
    "otherMatches",
    "about",
    "communityNotes",
    "learnMore",
    "whereSeen",
    "whenSeen",
    "oftenMistaken",
  ],
  higherRank: [
    "photos",
    "header",
    "higherRankPrompt",
    "otherMatches",
    "chooseOwnId",
    "about",
    "learnMore",
    "whereSeen",
    "whenSeen",
  ],
  // The header only shows in the no ID state for the Missing data chip
  noId: ["photos", "header", "noIdTooltip", "iconicPicker", "chooseOwnId", "addMoreMedia"],
  userSelected: ["photos", "header", "chooseOwnId", "otherMatches"],
};

// The modules that pick or change the ID. Your observation and the offline
// banner go after the last of these
const ID_CONTROLS: ModuleKey[] = ["otherMatches", "chooseOwnId", "addMoreMedia"];

const getModuleOrder = ( state: MatchV2State ): ModuleKey[] => {
  const order = DESIGN_ORDER[state.kind];
  const afterIdControls = Math.max( ...ID_CONTROLS.map( key => order.lastIndexOf( key ) ) ) + 1;
  // When data was missing, Your observation moves up and stays there for the
  // visit (MOB-2029), and the offline banner goes below it
  const placed: ModuleKey[] = state.startedWithMissingData
    ? ["yourObservation", "offlineBanner"]
    : ["offlineBanner"];
  return [
    ...order.slice( 0, afterIdControls ),
    ...placed,
    ...order.slice( afterIdControls ),
    ...( state.startedWithMissingData
      ? []
      : ["yourObservation" as const] ),
  ];
};

export default getModuleOrder;
