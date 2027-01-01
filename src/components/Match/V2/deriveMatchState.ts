import type { ApiSuggestion, ApiTaxon } from "api/types";
import Photo from "realmModels/Photo";
import type { RealmObservationPojo, RealmTaxon } from "realmModels/types";
import { isHumanTaxon } from "sharedHooks/useSuggestions/isolateHumans";

import type {
  MatchKind,
  MatchV2Observation,
  MatchV2State,
  MissingData,
  NoIdReason,
} from "./types";

const SPECIES_RANK_LEVEL = 10;

export const toMatchV2Observation = (
  observation: RealmObservationPojo,
): MatchV2Observation => {
  const photos = ( observation.observationPhotos || [] )
    .map( observationPhoto => Photo.getLocalPhotoUri( observationPhoto.photo?.localFilePath ) )
    .filter( ( uri ): uri is string => !!uri )
    .map( uri => ( { uri } ) );
  const soundCount = observation.observationSounds?.length || 0;
  const { latitude, longitude } = observation;
  return {
    uuid: observation.uuid,
    photos,
    soundCount,
    mediaCount: photos.length + soundCount,
    location: latitude != null && longitude != null
      ? {
        latitude,
        longitude,
        placeGuess: observation.place_guess,
        positional_accuracy: observation.positional_accuracy,
      }
      : null,
    observedOn: observation.observed_on_string
      || observation.time_observed_at
      || observation.observed_on
      || null,
    captive: !!observation.captive_flag,
  };
};

export const getMissingData = (
  observation: MatchV2Observation,
  isFetchingLocation = false,
): MissingData => ( {
  photoOrSound: observation.mediaCount === 0,
  location: observation.location === null && !isFetchingLocation,
  date: observation.observedOn === null,
} );

export const hasMissingData = ( missing: MissingData ) => (
  missing.photoOrSound || missing.location || missing.date
);

export interface DeriveMatchStateInput {
  observation: MatchV2Observation;
  // The suggestion shown as the match, after any choice the person made
  match?: ApiSuggestion;
  // Sorted by score, without `match`
  otherMatches: ApiSuggestion[];
  // Picked in taxon search
  userSelectedTaxon?: ApiTaxon | RealmTaxon;
  selectedIconicTaxon?: RealmTaxon;
  isLoading: boolean;
  isOffline: boolean;
  usingOfflineSuggestions: boolean;
  serverUnreachable: boolean;
  isRetrying: boolean;
  isFetchingLocation: boolean;
  startedWithMissingData: boolean;
}

const isSpeciesOrBelow = ( taxon: ApiTaxon ) => (
  taxon.rank_level !== undefined && taxon.rank_level <= SPECIES_RANK_LEVEL
);

const getNoIdReason = (
  observation: MatchV2Observation,
  otherMatches: ApiSuggestion[],
): NoIdReason => {
  if ( observation.photos.length === 0 && observation.soundCount > 0 ) return "soundOnly";
  if ( otherMatches.length > 0 ) return "notConfident";
  return "noResults";
};

const deriveMatchState = ( input: DeriveMatchStateInput ): MatchV2State => {
  const {
    observation,
    match,
    otherMatches,
    userSelectedTaxon,
    isLoading,
  } = input;

  const taxon = userSelectedTaxon || match?.taxon;
  const isHuman = !!taxon && isHumanTaxon( taxon );

  let kind: MatchKind = "noId";
  if ( userSelectedTaxon ) {
    kind = "userSelected";
  } else if ( match ) {
    kind = isHuman || isSpeciesOrBelow( match.taxon )
      ? "species"
      : "higherRank";
  }

  const missing = getMissingData( observation, input.isFetchingLocation );

  // Once the person picks their own ID, the AI's match goes back in the list
  // so they can switch to it again (MOB-2019). Their pick stays out of the list
  // when the AI suggested it too
  const visibleOtherMatches = userSelectedTaxon
    ? [...( match
      ? [match]
      : [] ), ...otherMatches]
      .filter( suggestion => suggestion.taxon.id !== userSelectedTaxon.id )
      .sort( ( a, b ) => b.combined_score - a.combined_score )
    : otherMatches;

  return {
    kind,
    noIdReason: kind === "noId" && !isLoading
      ? getNoIdReason( observation, otherMatches )
      : undefined,
    match: kind === "userSelected"
      ? undefined
      : match,
    taxon,
    selectedIconicTaxon: input.selectedIconicTaxon,
    otherMatches: visibleOtherMatches,
    isHuman,
    isLoading,
    isOffline: input.isOffline,
    usingOfflineSuggestions: input.usingOfflineSuggestions,
    serverUnreachable: input.serverUnreachable,
    isRetrying: input.isRetrying,
    isFetchingLocation: input.isFetchingLocation,
    missing,
    hasMissingData: hasMissingData( missing ),
    startedWithMissingData: input.startedWithMissingData,
  };
};

export default deriveMatchState;
