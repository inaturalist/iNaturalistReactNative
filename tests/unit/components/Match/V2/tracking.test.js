import deriveMatchState from "components/Match/V2/deriveMatchState";
import { commonMatchParams, matchStateParam } from "components/Match/V2/tracking";

const suggestion = ( id, rankLevel ) => ( {
  combined_score: 90,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10 );
const GENUS = suggestion( 2, 20 );

const PHOTO_OBSERVATION = {
  uuid: "obs-1",
  photos: [{ uri: "https://example.com/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const SOUND_OBSERVATION = {
  ...PHOTO_OBSERVATION,
  photos: [],
  soundCount: 1,
  mediaCount: 1,
};

const stateWith = ( overrides, observation = PHOTO_OBSERVATION ) => deriveMatchState( {
  observation,
  otherMatches: [],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverFailed: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

describe( "Match tracking", ( ) => {
  describe( "matchStateParam", ( ) => {
    it.each( [
      ["species", { match: SPECIES }],
      ["higher_rank", { match: GENUS }],
      ["no_id", { }],
      [
        "user_chosen",
        { match: SPECIES, userSelectedTaxon: { id: 5, name: "Chosen", rank_level: 10 } },
      ],
    ] )( "is %s for a photo draft", ( expected, overrides ) => {
      expect( matchStateParam( stateWith( overrides ), PHOTO_OBSERVATION ) ).toBe( expected );
    } );

    it( "is sound for a sound-only draft without an ID", ( ) => {
      const state = stateWith( { }, SOUND_OBSERVATION );
      expect( matchStateParam( state, SOUND_OBSERVATION ) ).toBe( "sound" );
    } );

    it( "is no_id for a draft with a photo and a sound", ( ) => {
      const observation = { ...PHOTO_OBSERVATION, soundCount: 1, mediaCount: 2 };
      expect( matchStateParam( stateWith( { }, observation ), observation ) ).toBe( "no_id" );
    } );

    it( "is user_chosen for a sound-only draft with the person's own ID", ( ) => {
      const state = stateWith(
        { userSelectedTaxon: { id: 5, name: "Chosen", rank_level: 10 } },
        SOUND_OBSERVATION,
      );
      expect( matchStateParam( state, SOUND_OBSERVATION ) ).toBe( "user_chosen" );
    } );
  } );

  describe( "commonMatchParams", ( ) => {
    it( "describes a complete draft online, signed in", ( ) => {
      expect( commonMatchParams( stateWith( { match: SPECIES } ), PHOTO_OBSERVATION, true ) )
        .toEqual( {
          optimisticObservationUuid: "obs-1",
          match_version: "match_v2",
          match_state: "species",
          is_offline: 0,
          signed_in: 1,
          has_media: 1,
          has_location: 1,
          has_date: 1,
        } );
    } );

    it( "flags missing fields, offline and signed out as 0 or 1", ( ) => {
      const observation = {
        ...PHOTO_OBSERVATION,
        photos: [],
        mediaCount: 0,
        location: null,
        observedOn: null,
      };
      const state = stateWith( { match: SPECIES, isOffline: true }, observation );
      expect( commonMatchParams( state, observation, false ) ).toEqual( expect.objectContaining( {
        is_offline: 1,
        signed_in: 0,
        has_media: 0,
        has_location: 0,
        has_date: 0,
      } ) );
    } );
  } );
} );
