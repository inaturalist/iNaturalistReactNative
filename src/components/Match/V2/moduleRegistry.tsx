// Looks up each Match V2 module by key. Each module lives in its own file in
// modules/, with its visibility rule and Component, so building a module
// doesn't touch this file
import type { MatchV2Module, ModuleKey } from "./modules";
import about from "./modules/About";
import addMoreMedia from "./modules/AddMoreMedia";
import chooseOwnId from "./modules/ChooseOwnId";
import communityNotes from "./modules/CommunityNotes";
import header from "./modules/Header";
import higherRankPrompt from "./modules/HigherRankPrompt";
import iconicPicker from "./modules/IconicPicker";
import learnMore from "./modules/LearnMore";
import noIdTooltip from "./modules/NoIdTooltip";
import offlineBanner from "./modules/OfflineBanner";
import oftenMistaken from "./modules/OftenMistaken";
import otherMatches from "./modules/OtherMatches";
import photos from "./modules/Photos";
import whenSeen from "./modules/WhenSeen";
import whereSeen from "./modules/WhereSeen";
import yourObservation from "./modules/YourObservation";

const MODULES: Record<ModuleKey, MatchV2Module> = {
  photos,
  header,
  higherRankPrompt,
  otherMatches,
  chooseOwnId,
  noIdTooltip,
  iconicPicker,
  addMoreMedia,
  about,
  communityNotes,
  learnMore,
  whereSeen,
  whenSeen,
  oftenMistaken,
  yourObservation,
  offlineBanner,
};

export default MODULES;
