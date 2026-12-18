import type Realm from "realm";
import User from "realmModels/User";
import { NO, YES } from "sharedHelpers/analyticsEvents";
import { logFirebaseEvent } from "sharedHelpers/tracking";

// Uploads that have succeeded since the last obs_upload_complete. Held here
// rather than in the upload slice, so ObsEdit's mid-batch slice reset doesn't
// lose them.
const unreported = {
  count: 0,
  includesFirstObs: false,
};

// createdObservation is false when the upload was an edit to an observation
// already on the server.
export const recordObservationUploaded = ( realm: Realm, createdObservation: boolean ) => {
  unreported.count += 1;
  if ( !createdObservation ) return;
  // Saved from the account's profile at sign-in, and missing if that fetch
  // failed, which leaves the Realm check to decide
  const profileObservationsCount = User.currentUser( realm )?.observations_count ?? 0;
  // Realm holds the account's recent observations once My Observations has
  // fetched them, so being the only synced one stands in for being the
  // account's first. An upload can finish before that fetch does, which is
  // what the profile's count covers.
  const syncedObservationsCount = realm.objects( "Observation" )
    .filtered( "_synced_at != null" ).length;
  if ( profileObservationsCount === 0 && syncedObservationsCount === 1 ) {
    unreported.includesFirstObs = true;
  }
};

// For the end of a batch of uploads, whether the queue emptied or was stopped
export const logUploadsFinished = ( ) => {
  if ( unreported.count === 0 ) return;
  logFirebaseEvent( "obs_upload_complete", {
    count: unreported.count,
    includes_first_obs: unreported.includesFirstObs
      ? YES
      : NO,
  } );
  unreported.count = 0;
  unreported.includesFirstObs = false;
};
