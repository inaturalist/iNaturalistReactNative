import { useState } from "react";
import type { RealmObservationPhotoPojo, RealmObservationPojo } from "realmModels/types";

import locationAfterAddedPhotos from "./helpers/locationAfterAddedPhotos";

type LocationUpdate = ReturnType<typeof locationAfterAddedPhotos>;

interface Args {
  observation: RealmObservationPojo | null;
  photos?: RealmObservationPhotoPojo[];
  fetchingLocation: boolean;
  suggestionLatitude?: number | null;
  setNeedLocation: ( needLocation: boolean ) => void;
  setSuggestionLocation: (
    location: NonNullable<LocationUpdate["suggestionLocation"]>,
  ) => void;
  setHasRefetchedSuggestions: ( hasRefetched: boolean ) => void;
}

// ObsEdit and Suggestions read the observation again each time they open.
// Match stays mounted while photos are added, so it asks here instead
const useLocationAfterAddedPhotos = ( {
  observation,
  photos,
  fetchingLocation,
  suggestionLatitude,
  setNeedLocation,
  setSuggestionLocation,
  setHasRefetchedSuggestions,
}: Args ) => {
  const [photosAtLocationCheck, setPhotosAtLocationCheck] = useState( photos );
  if ( photos !== photosAtLocationCheck ) {
    setPhotosAtLocationCheck( photos );
    const locationUpdate = locationAfterAddedPhotos( {
      observation,
      fetchingLocation,
      suggestionLatitude,
    } );
    if ( locationUpdate.stopFetchingLocation ) {
      setNeedLocation( false );
    }
    if ( locationUpdate.suggestionLocation ) {
      setSuggestionLocation( locationUpdate.suggestionLocation );
      setHasRefetchedSuggestions( true );
    }
  }
};

export default useLocationAfterAddedPhotos;
