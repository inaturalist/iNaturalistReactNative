import { DocumentDirectoryPath } from "@dr.pogodin/react-native-fs";
import { photoLibraryPhotosPath, rotatedOriginalPhotosPath } from "appConstants/paths";
import type { RealmObservationPojo } from "realmModels/types";
import {
  TARGET_POSITIONAL_ACCURACY,
} from "sharedHooks/useWatchPosition";

// In theory all of these functions belong in Observation.js... but we often
// map API responses to behave like Realm records, so they don't always have
// the methods

function originalPhotoUri( observation: RealmObservationPojo ) {
  return observation?.observationPhotos?.[0]?.originalPhotoUri || "";
}

function isNew( observation: RealmObservationPojo ) {
  return (
    observation
    && !observation._created_at
    && !observation._synced_at
  );
}

function isFromGallery( observation: RealmObservationPojo ) {
  return originalPhotoUri( observation ).includes( photoLibraryPhotosPath );
}

function isFromSharing( observation: RealmObservationPojo ) {
  // Shared photo paths will look something like Shared/AppGroup/sdgsdgsdgk
  const uri = originalPhotoUri( observation );
  return uri && !uri.includes( DocumentDirectoryPath );
}

function isFromCamera( observation: RealmObservationPojo ) {
  return originalPhotoUri( observation ).includes( rotatedOriginalPhotosPath );
}

function shouldFetchObservationLocation( observation: RealmObservationPojo | null ) {
  const latitude = observation?.latitude;
  const longitude = observation?.longitude;
  const hasLocation = !!( latitude && longitude );
  const accGoodEnough = (
    observation?.positional_accuracy
    && observation.positional_accuracy <= TARGET_POSITIONAL_ACCURACY
  );

  return observation
    && isNew( observation )
    && ( !hasLocation || ( isFromCamera( observation ) && !accGoodEnough ) )
    && !isFromGallery( observation )
    && !isFromSharing( observation );
}

export default shouldFetchObservationLocation;
