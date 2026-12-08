// Firebase events for the Match screen, per "Match screen redesign:
// engineering tracking spec" (Nov 23, 2026). Every Match event carries the
// common params below
import { useCallback } from "react";
import { logFirebaseEvent } from "sharedHelpers/tracking";
import useCurrentUser from "sharedHooks/useCurrentUser";

import { useMatchV2 } from "./MatchV2Context";
import type { MatchV2Observation, MatchV2State } from "./types";

// The spec's match_action values (section 5), named for what the control
// does, not its label. Save, Discard and Back are match_screen_exit outcomes,
// not actions
export type MatchAction =
  | "edit_observation"
  | "add_media"
  | "media_added"
  | "suggestion_rerun"
  | "edit_chosen_id"
  | "open_missing_data"
  | "expand_other_matches"
  | "collapse_other_matches"
  | "choose_alternate_match"
  | "open_taxon_search"
  | "set_own_id"
  | "cancel_taxon_search"
  | "pick_group"
  | "open_wikipedia"
  | "open_taxon_details"
  | "expand_map"
  | "open_lookalike"
  | "edit_location"
  | "edit_date"
  | "fix_missing_field"
  | "set_captive";

export type MatchStateParam = "species" | "higher_rank" | "no_id" | "sound" | "user_chosen";

// Yes/no params are 1/0 ints, counts and positions are ints, and nothing may
// carry a taxon name, username, free text or coordinates
export type MatchEventParams = Record<string, string | number>;

const asInt = ( value: boolean ) => ( value
  ? 1
  : 0 );

// The design's no ID state, split so sound-only drafts can be read apart. A
// draft with a photo and a sound uses the photo's result
export const matchStateParam = (
  state: MatchV2State,
  observation: MatchV2Observation,
): MatchStateParam => {
  switch ( state.kind ) {
    case "species": return "species";
    case "higherRank": return "higher_rank";
    case "userSelected": return "user_chosen";
    default:
      return observation.photos.length === 0 && observation.soundCount > 0
        ? "sound"
        : "no_id";
  }
};

export const commonMatchParams = (
  state: MatchV2State,
  observation: MatchV2Observation,
  signedIn: boolean,
): MatchEventParams => ( {
  // Existing name for the draft's uuid; equals observations.uuid after upload
  optimisticObservationUuid: observation.uuid,
  match_version: "match_v2",
  match_state: matchStateParam( state, observation ),
  is_offline: asInt( state.isOffline ),
  signed_in: asInt( signedIn ),
  has_media: asInt( observation.mediaCount > 0 ),
  has_location: asInt( !state.missing.location ),
  has_date: asInt( !state.missing.date ),
} );

// Returns a function that logs match_action with the common params, as the
// screen is when the control is used
export const useLogMatchAction = ( ) => {
  const { state, observation } = useMatchV2( );
  const signedIn = !!useCurrentUser( );
  return useCallback( ( action: MatchAction, params: MatchEventParams = {} ) => {
    logFirebaseEvent( "match_action", {
      ...commonMatchParams( state, observation, signedIn ),
      action,
      ...params,
    } );
  }, [state, observation, signedIn] );
};
