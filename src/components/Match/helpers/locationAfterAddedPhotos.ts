import type { RealmObservationPojo } from "realmModels/types";
import shouldFetchObservationLocation from "sharedHelpers/shouldFetchObservationLocation";

interface Args {
  observation: RealmObservationPojo | null;
  fetchingLocation: boolean;
  suggestionLatitude?: number | null;
}

// Match stays mounted while photos are added. ObsEdit and Suggestions remount
// and read the observation again, so they pick this up for free
const locationAfterAddedPhotos = ( {
  observation,
  fetchingLocation,
  suggestionLatitude,
}: Args ) => {
  const latitude = observation?.latitude;
  return {
    stopFetchingLocation: fetchingLocation
      && !shouldFetchObservationLocation( observation ),
    suggestionLocation: !suggestionLatitude && latitude
      ? { latitude, longitude: observation?.longitude }
      : null,
  };
};

export default locationAfterAddedPhotos;
