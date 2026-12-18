import type Realm from "realm";
import { NO, YES } from "sharedHelpers/analyticsEvents";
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
// account's first, without asking the server. An upload can finish before
// that fetch does, which is what the account's own count covers.
const isOnlySyncedObservation = ( realm: Realm ) => (
  realm.objects( "Observation" ).filtered( "_synced_at != null" ).length === 1
);

// The count comes from the account's profile, saved at sign-in. It's unknown
// when that fetch failed, which leaves the Realm check to decide.
const accountHadObservations = ( accountObservationsCount?: number | null ) => (
  typeof accountObservationsCount === "number" && accountObservationsCount > 0
);

// createdObservation is false when the upload was an edit to an observation
// already on the server. accountObservationsCount is the account's count from
// before the upload started.
export const recordObservationUploaded = (
  realm: Realm,
  createdObservation: boolean,
  accountObservationsCount?: number | null,
) => {
  unreported.count += 1;
  if (
    createdObservation
    && !accountHadObservations( accountObservationsCount )
    && isOnlySyncedObservation( realm )
  ) {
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
