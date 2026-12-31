import type {
  ApiExemplarIdentification,
  ApiMatchTaxon,
  ApiPhoto,
  ApiSimilarSpecies,
  ApiSuggestion,
  ApiTaxon,
} from "api/types";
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
    positional_accuracy: number | null;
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
  // Sorted by score, without `match` or the person's own pick
  otherMatches: ApiSuggestion[];
  // TODO: unclear how we're handling isHuman
  isHuman: boolean;
  isLoading: boolean;
  // No connection when the result first appeared, or at the last retry. Held in
  // between, so a flapping connection doesn't change the screen
  isOffline: boolean;
  // The on-device model was asked instead of the server (loading, answered or
  // failed): offline, or online after serverFailed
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

// Data fetched for a module. "idle" when nothing is fetched: offline, or
// nothing to fetch
export interface Loadable<T> {
  status: "idle" | "loading" | "success" | "error";
  data?: T;
}

// An identifier's note about a taxon, as plain text
export interface IdTip {
  text: string;
  login?: string;
  iconUrl?: string;
}

// Online data the modules show, all fetched by useMatchV2Data so retry
// refetches it together. A module that needs more adds a field here and its
// query there
export interface MatchV2Data {
  // The taxon the screen is about, for photos (MOB-2016), the status chip
  // (MOB-1546) and About (MOB-2023). Null when the API has no such taxon
  taxon: Loadable<ApiMatchTaxon | null>;
  // Look-alikes of the taxon the screen is about, for Often mistaken for
  // (MOB-2028). Null when the response had no results
  similarSpecies: Loadable<ApiSimilarSpecies[] | null>;
  // How many observations of the taxon there are in each month, January first,
  // for When it's seen (MOB-2027). Null when the response had no results
  monthCounts: Loadable<number[] | null>;
  // Whether the signed-in person has uploaded an observation of the taxon, or
  // of one below it, for the New chip (MOB-2046)
  hasUserObservedTaxon: Loadable<boolean>;
  // Exemplar identifications of the species matched, for Community notes (MOB-2024)
  exemplarIdentifications: Loadable<ApiExemplarIdentification[]>;
  // The top ID tip for each species among the other matches, by taxon ID
  // (MOB-2075). Idle until its card is about to be seen, and null when there's
  // no tip. Optional, so one that fails doesn't count as failed. Empty when tips
  // aren't shown at all
  idTips: Partial<Record<number, Loadable<IdTip | null>>>;
  // Some of it didn't load, so the retry banner shows (MOB-2043)
  failed: boolean;
}

export interface OpenTaxonDetailsOptions {
  taxonId?: number;
  photo?: ApiPhoto | RealmPhoto;
  // False for a taxon the person chose, such as a look-alike. Unset for the
  // match itself, which TaxonDetails treats as a vision identification
  usesVision?: boolean;
}

export interface MatchV2Actions {
  save: ( ) => Promise<void>;
  discard: ( ) => void;
  goBack: ( ) => void;
  editObservation: ( ) => void;
  chooseAlternative: ( taxonId: number ) => void;
  // Fetches ID tips for these other matches, if they aren't already
  requestIdTips: ( taxonIds: number[] ) => void;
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
