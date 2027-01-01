import deriveMatchState from "components/Match/V2/deriveMatchState";
import { getIconicTaxonChipGroup } from "components/Match/V2/modules/IconicTaxonChip";

const suggestion = ( id, rankLevel, iconicTaxonName ) => ( {
  combined_score: 90,
  taxon: {
    id, name: `Taxon ${id}`, rank_level: rankLevel, iconic_taxon_name: iconicTaxonName,
  },
} );

const PLANT_SPECIES = suggestion( 1, 10, "Plantae" );
const PLANT_GENUS = suggestion( 2, 20, "Plantae" );
const HUMAN = suggestion( 43584, 10, "Mammalia" );

const observation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const chipGroupFor = overrides => getIconicTaxonChipGroup( deriveMatchState( {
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

describe( "getIconicTaxonChipGroup", ( ) => {
  it( "is the iconic taxon for a species match", ( ) => {
    expect( chipGroupFor( { match: PLANT_SPECIES } ) ).toBe( "Plantae" );
  } );

  it.each( [
    ["a higher-rank match", { match: PLANT_GENUS }],
    ["the person's own species ID", { userSelectedTaxon: PLANT_SPECIES.taxon }],
    ["a human match", { match: HUMAN }],
    ["no ID", { }],
    ["a species with no iconic taxon", { match: suggestion( 3, 10, null ) }],
    ["a species outside the iconic taxa", { match: suggestion( 4, 10, "Bacteria" ) }],
  ] )( "is undefined for %s", ( _description, overrides ) => {
    expect( chipGroupFor( overrides ) ).toBeUndefined( );
  } );
} );
