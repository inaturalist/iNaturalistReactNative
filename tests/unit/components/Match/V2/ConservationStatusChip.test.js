import deriveMatchState from "components/Match/V2/deriveMatchState";
import {
  getConservationStatus,
  showsStatusRow,
} from "components/Match/V2/modules/ConservationStatusChip";

const suggestion = ( id, rankLevel ) => ( {
  combined_score: 90,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10 );
const GENUS = suggestion( 2, 20 );
const HUMAN = suggestion( 43584, 10 );

const observation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const showsStatusRowFor = overrides => showsStatusRow( deriveMatchState( {
  observation,
  otherMatches: [],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverUnreachable: false,
  isRetrying: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} ) );

describe( "showsStatusRow", ( ) => {
  it( "is true for a species match", ( ) => {
    expect( showsStatusRowFor( { match: SPECIES } ) ).toBe( true );
  } );

  it.each( [
    ["a higher-rank match", { match: GENUS }],
    ["the person's own species ID", { userSelectedTaxon: SPECIES.taxon }],
    ["a human match", { match: HUMAN }],
    ["no ID", { }],
    ["a species match offline", {
      match: SPECIES, isOffline: true, usingOfflineSuggestions: true,
    }],
  ] )( "is false for %s", ( _description, overrides ) => {
    expect( showsStatusRowFor( overrides ) ).toBe( false );
  } );
} );

describe( "getConservationStatus", ( ) => {
  it.each( [
    [10, undefined],
    [20, "threatened"],
    [30, "threatened"],
    [40, "endangered"],
    [50, "endangered"],
    [60, undefined],
    [70, undefined],
  ] )( "for IUCN %s is %s", ( iucn, expected ) => {
    expect( getConservationStatus( {
      id: 1, conservation_status: { authority: "IUCN Red List", iucn, status: "x" },
    } ) ).toBe( expected );
  } );

  it( "is undefined for a taxon with no conservation status", ( ) => {
    expect( getConservationStatus( { id: 1, conservation_status: null } ) ).toBeUndefined( );
  } );
} );
