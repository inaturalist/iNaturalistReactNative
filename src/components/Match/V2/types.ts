import type { ApiPhoto, ApiSuggestion, ApiTaxon } from "api/types";
import type { RealmPhoto, RealmTaxon } from "realmModels/types";

// The four layouts in the design
export type MatchKind = "species" | "higherRank" | "noId" | "userSelected";

// TODO: unclear how we're handling notConfident just yet
export type NoIdReason = "soundOnly" | "noResults" | "notConfident";

export interface MissingData {
  photoOrSound: boolean;
  // should not be counted as missing while the location is still being fetched
  location: boolean;
  date: boolean;
}

export interface MatchV2Observation {
  uuid: string;
  // In display order
  photos: { uri: string }[];
  soundCount: number;
  mediaCount: number;
  location: {
    latitude: number;
    longitude: number;
    placeGuess: string | null;
  } | null;
  observedOn: string | null;
  captive: boolean;
}

export interface MatchV2State {
  kind: MatchKind;
  // Only set for "noId" once the AI has answered
  noIdReason?: NoIdReason;
  // The AI suggestion shown as the match: the top one, or another the person
  // chose. Unset for "noId" and "userSelected"
  match?: ApiSuggestion;
  // The taxon the screen is about: the person's own pick, else the match's
  taxon?: ApiTaxon | RealmTaxon;
  // The iconic taxon picked in the group picker (MOB-2022), if any
  selectedIconicTaxon?: RealmTaxon;
  // Sorted by score, without `match`
  otherMatches: ApiSuggestion[];
  // TODO: unclear how we're handling isHuman
  isHuman: boolean;
  isLoading: boolean;
  // informed by NetInfo at state level for functional consistency
  isOffline: boolean;
  usingOfflineSuggestions: boolean;
  // The online request errored or timed out while the phone was connected
  serverFailed: boolean;
  isFetchingLocation: boolean;
  missing: MissingData;
  hasMissingData: boolean;
  // Whether data was missing when the result first appeared. Stays the same
  // for the rest of the visit
  startedWithMissingData: boolean;
}

export interface OpenTaxonDetailsOptions {
  taxonId?: number;
  photo?: ApiPhoto | RealmPhoto;
}

export interface MatchV2Actions {
  save: ( ) => Promise<void>;
  discard: ( ) => void;
  goBack: ( ) => void;
  editObservation: ( ) => void;
  chooseAlternative: ( taxonId: number ) => void;
  selectIconicTaxon: ( taxon: RealmTaxon ) => void;
  openTaxonSearch: ( ) => void;
  openTaxonDetails: ( options?: OpenTaxonDetailsOptions ) => void;
  openMediaViewer: ( index: number ) => void;
  addMedia: ( ) => void;
  // Asks for location permission if there's no location and no permission,
  // otherwise opens the location picker
  addLocation: ( ) => void;
  openLocationPicker: ( ) => void;
  openDatePicker: ( ) => void;
  setCaptive: ( captive: boolean ) => void;
  retry: ( ) => void;
}
