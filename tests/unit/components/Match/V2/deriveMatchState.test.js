import { photoUploadPath } from "appConstants/paths";
import deriveMatchState, {
  toMatchV2Observation,
} from "components/Match/V2/deriveMatchState";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10, 95 );
const SUBSPECIES = suggestion( 2, 5, 90 );
const GENUS = suggestion( 3, 20, 85 );
const OTHER_SPECIES = suggestion( 4, 10, 40 );
const COMMON_ANCESTOR = suggestion( 5, 30, 70 );
const HUMAN = suggestion( 43584, 10, 90 );
const HOMO = { combined_score: 90, taxon: { id: 43583, name: "Homo", rank_level: 20 } };

const completeObservation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const derive = overrides => deriveMatchState( {
  observation: completeObservation,
  otherMatches: [],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverUnreachable: false,
  isRetrying: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

describe( "deriveMatchState", ( ) => {
  describe( "kind", ( ) => {
    it.each( [
      ["species", "a species match", SPECIES],
      ["species", "a match below species", SUBSPECIES],
      ["higherRank", "a match above species", GENUS],
      ["higherRank", "a match with no rank", { combined_score: 80, taxon: { id: 9, name: "?" } }],
      ["higherRank", "a common ancestor match", COMMON_ANCESTOR],
    ] )( "is %s for %s", ( kind, _description, match ) => {
      expect( derive( { match } ) ).toMatchObject( { kind, match, taxon: match.taxon } );
    } );

    it( "is userSelected when the person picked their own ID, even with an AI match", ( ) => {
      const userSelectedTaxon = { id: 99, name: "Picked" };
      const state = derive( { match: SPECIES, userSelectedTaxon } );
      expect( state ).toMatchObject( { kind: "userSelected", taxon: userSelectedTaxon } );
      expect( state.match ).toBeUndefined( );
    } );

    it( "puts the AI's match back among the other matches, by score, once the person picks "
      + "their own ID", ( ) => {
      const state = derive( {
        match: GENUS,
        otherMatches: [SUBSPECIES, OTHER_SPECIES],
        userSelectedTaxon: { id: 99, name: "Picked" },
      } );
      expect( state.otherMatches ).toEqual( [SUBSPECIES, GENUS, OTHER_SPECIES] );
    } );

    it.each( [
      ["the AI's match", GENUS, [SUBSPECIES, OTHER_SPECIES]],
      ["another match", OTHER_SPECIES, [SUBSPECIES, GENUS]],
    ] )( "leaves the person's own pick out of the other matches when it was %s", (
      _description,
      picked,
      expected,
    ) => {
      const state = derive( {
        match: GENUS,
        otherMatches: [SUBSPECIES, OTHER_SPECIES],
        userSelectedTaxon: picked.taxon,
      } );
      expect( state.otherMatches ).toEqual( expected );
    } );

    it.each( [
      ["Homo sapiens", HUMAN],
      ["the genus Homo", HOMO],
    ] )( "is species for a match on %s, and isHuman is set", ( _name, match ) => {
      expect( derive( { match } ) ).toMatchObject( { kind: "species", isHuman: true } );
    } );

    it( "sets isHuman when the person picks human themselves", ( ) => {
      expect( derive( { match: SPECIES, userSelectedTaxon: HUMAN.taxon } ) )
        .toMatchObject( { kind: "userSelected", isHuman: true } );
    } );

    it( "doesn't set isHuman for other taxa or no match", ( ) => {
      expect( derive( { match: SPECIES } ).isHuman ).toBe( false );
      expect( derive( { } ).isHuman ).toBe( false );
    } );

    it( "is noId with no match, and a picked group doesn't change that", ( ) => {
      const selectedIconicTaxon = { id: 47126, name: "Plantae" };
      expect( derive( { selectedIconicTaxon } ) ).toMatchObject( {
        kind: "noId",
        selectedIconicTaxon,
        taxon: undefined,
      } );
    } );
  } );

  describe( "noIdReason", ( ) => {
    it( "is noResults when the AI found nothing", ( ) => {
      expect( derive( { } ).noIdReason ).toBe( "noResults" );
    } );

    it( "is notConfident when the AI found results but no match", ( ) => {
      expect( derive( { otherMatches: [OTHER_SPECIES] } ).noIdReason ).toBe( "notConfident" );
    } );

    it( "is soundOnly for an observation with sounds and no photos", ( ) => {
      const observation = {
        ...completeObservation, photos: [], soundCount: 1, mediaCount: 1,
      };
      expect( derive( { observation } ).noIdReason ).toBe( "soundOnly" );
    } );

    it( "is unset while the AI is still answering", ( ) => {
      expect( derive( { isLoading: true } ).noIdReason ).toBeUndefined( );
    } );

    it( "is unset when there's a match", ( ) => {
      expect( derive( { match: SPECIES } ).noIdReason ).toBeUndefined( );
    } );
  } );

  describe( "missing data", ( ) => {
    it( "reports nothing missing for a complete observation", ( ) => {
      expect( derive( { } ) ).toMatchObject( {
        missing: { photoOrSound: false, location: false, date: false },
        hasMissingData: false,
      } );
    } );

    it.each( [
      ["photoOrSound", { photos: [], soundCount: 0, mediaCount: 0 }],
      ["location", { location: null }],
      ["date", { observedOn: null }],
    ] )( "reports missing %s", ( field, observationOverrides ) => {
      const state = derive( { observation: { ...completeObservation, ...observationOverrides } } );
      expect( state.missing[field] ).toBe( true );
      expect( state.hasMissingData ).toBe( true );
    } );

    it( "doesn't report a missing location while it's still being fetched", ( ) => {
      const state = derive( {
        observation: { ...completeObservation, location: null },
        isFetchingLocation: true,
      } );
      expect( state.missing.location ).toBe( false );
      expect( state.hasMissingData ).toBe( false );
    } );

    it( "passes through whether data was missing at the start", ( ) => {
      expect( derive( { startedWithMissingData: true } ).startedWithMissingData ).toBe( true );
    } );
  } );
} );

describe( "toMatchV2Observation", ( ) => {
  const observation = overrides => toMatchV2Observation( {
    uuid: "obs-1",
    observationPhotos: [],
    observationSounds: [],
    latitude: null,
    longitude: null,
    place_guess: null,
    observed_on_string: null,
    captive_flag: null,
    ...overrides,
  } );

  it( "lists local photos in order", ( ) => {
    expect( observation( {
      observationPhotos: [
        { photo: { localFilePath: "/some/where/photoUploads/1.jpg" } },
        { photo: { localFilePath: "/some/where/photoUploads/2.jpg" } },
      ],
    } ).photos ).toEqual( [
      { uri: `file://${photoUploadPath}/1.jpg` },
      { uri: `file://${photoUploadPath}/2.jpg` },
    ] );
  } );

  it( "counts photos and sounds as media", ( ) => {
    expect( observation( {
      observationPhotos: [{ photo: { localFilePath: "/some/where/photoUploads/1.jpg" } }],
      observationSounds: [{ sound: {} }, { sound: {} }],
    } ) ).toMatchObject( { soundCount: 2, mediaCount: 3 } );
  } );

  it( "has no location without both coordinates", ( ) => {
    expect( observation( { latitude: 41.5 } ).location ).toBeNull( );
  } );

  it( "treats zero as a coordinate", ( ) => {
    expect( observation( { latitude: 0, longitude: 0 } ).location ).toEqual( {
      latitude: 0, longitude: 0, placeGuess: null,
    } );
  } );

  it( "uses the observed date string, falling back to the observed time", ( ) => {
    expect( observation( { observed_on_string: "2026-11-25 10:00" } ).observedOn )
      .toBe( "2026-11-25 10:00" );
    expect( observation( { time_observed_at: "2026-11-25T10:00:00Z" } ).observedOn )
      .toBe( "2026-11-25T10:00:00Z" );
    expect( observation( { } ).observedOn ).toBeNull( );
  } );

  it( "reads captive as a boolean", ( ) => {
    expect( observation( { captive_flag: true } ).captive ).toBe( true );
    expect( observation( { } ).captive ).toBe( false );
  } );
} );
