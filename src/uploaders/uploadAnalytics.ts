import type Realm from "realm";
import { logFirebaseEvent } from "sharedHelpers/tracking";

// Uploads that have succeeded since the last obs_upload_complete. Held here
// rather than in the upload slice, so ObsEdit's mid-batch slice reset doesn't
// lose them.
const unreported = {
  count: 0,
  includesFirstObs: false,
};

// Realm holds the account's recent observations once My Observations has
// fetched them, so being the only synced observation stands in for being the
// account's first, without asking the server
const isOnlySyncedObservation = ( realm: Realm ) => (
  realm.objects( "Observation" ).filtered( "_synced_at != null" ).length === 1
);

// createdObservation is false when the upload was an edit to an observation
// already on the server.
export const recordObservationUploaded = ( realm: Realm, createdObservation: boolean ) => {
  unreported.count += 1;
  if ( createdObservation && isOnlySyncedObservation( realm ) ) {
    unreported.includesFirstObs = true;
  }
};

// For the end of a batch of uploads, whether the queue emptied or was stopped
export const logUploadsFinished = ( ) => {
  if ( unreported.count === 0 ) return;
  logFirebaseEvent( "obs_upload_complete", {
    count: unreported.count,
    includes_first_obs: unreported.includesFirstObs
      ? 1
      : 0,
  } );
  unreported.count = 0;
  unreported.includesFirstObs = false;
};
