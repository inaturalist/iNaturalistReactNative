// Helpers for working with Realm or API records
import type { ApiObservationPhoto } from "api/types";
import type { RealmPhoto } from "realmModels/types";

// Fields read below. Callers pass Realm observations, API observations (Explore)
// and the mapped objects from Observation.mapObservationForMyObs*Mode.
export interface ObservationMedia {
  observationPhotos?: { photo?: RealmPhoto | null }[];
  observation_photos?: ApiObservationPhoto[];
  observationSounds?: unknown[];
  observation_sounds?: unknown[];
}

export function photoFromObservation( observation?: ObservationMedia ) {
  return observation?.observationPhotos?.[0]?.photo
    || observation?.observation_photos?.[0]?.photo
    || null;
}

export function photoCountFromObservation( observation: ObservationMedia ) {
  return observation?.observationPhotos?.length
    || observation?.observation_photos?.length
    || 0;
}

export function observationHasSound( observation: ObservationMedia ) {
  return !!(
    observation?.observationSounds?.length
    || observation?.observation_sounds?.length
  );
}
