import type { ApiPhoto, ApiSuggestion, ApiTaxon } from "api/types";
import type { RealmPhoto, RealmTaxon } from "realmModels/types";

// The four layouts in the design
export type MatchKind = "species" | "higherRank" | "noId" | "userSelected";

// Why there's no match, for the no-ID copy (MOB-2021). "notConfident" means the AI
// returned results but none was confident enough to be the match
export type NoIdReason = "soundOnly" | "noResults" | "notConfident";

// No media field: Match always opens with a photo, or a sound for a
// sound-only observation
export interface MissingData {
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
  chosenGroup?: RealmTaxon;
  // Sorted by score, without `match`
  otherMatches: ApiSuggestion[];
  // Whether the screen's taxon is human. A human AI match is "species" at any
  // rank, and modules that don't make sense for people hide
  isHuman: boolean;
  isLoading: boolean;
  // The phone has no connection, per NetInfo
  isOffline: boolean;
  // Showing an offline result: the AI answered with the on-device model,
  // which also happens online when the server fails
  usingOfflineSuggestions: boolean;
  // The online request errored or timed out while the phone was connected.
  // Offline is isOffline
  serverFailed: boolean;
  isFetchingLocation: boolean;
  missing: MissingData;
  hasMissingData: boolean;
  // Whether data was missing when the result first appeared. Stays the same
  // for the rest of the visit (MOB-2029)
  startedWithMissingData: boolean;
}

export interface OpenTaxonDetailsOptions {
  // Defaults to the screen's taxon
  taxonId?: number;
  photo?: ApiPhoto | RealmPhoto;
}

export interface MatchV2Actions {
  save: ( ) => Promise<void>;
  discard: ( ) => void;
  goBack: ( ) => void;
  editObservation: ( ) => void;
  chooseAlternative: ( taxonId: number ) => void;
  chooseGroup: ( taxon: RealmTaxon ) => void;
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
