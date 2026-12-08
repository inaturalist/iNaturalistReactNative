import saveMatchTaxa from "components/Match/V2/saveMatchTaxa";
import setupUniqueRealm from "tests/helpers/uniqueRealm";

// UNIQUE REALM SETUP
const mockRealmIdentifier = __filename;
const { mockRealmModelsIndex, uniqueRealmBeforeAll, uniqueRealmAfterAll } = setupUniqueRealm(
  mockRealmIdentifier,
);
jest.mock( "realmModels/index", ( ) => mockRealmModelsIndex );
beforeAll( uniqueRealmBeforeAll );
afterAll( uniqueRealmAfterAll );
// /UNIQUE REALM SETUP

const realm = ( ) => global.mockRealms[mockRealmIdentifier];

const persistable = ( id, overrides = {} ) => ( {
  id,
  ancestor_ids: [48460, 1, 47120, id],
  default_photo: {
    attribution: "(c) Someone, some rights reserved (CC BY)",
    hidden: false,
    id: id * 10,
    license_code: "cc-by",
    url: `https://example.com/photos/${id * 10}/square.jpg`,
  },
  iconic_taxon_name: "Insecta",
  name: `Taxon ${id}`,
  preferred_common_name: `Common ${id}`,
  rank: "species",
  rank_level: 10,
  ...overrides,
} );

// A look-alike's taxon from similar_species
const LOOK_ALIKE_TAXON = persistable( 58586 );

// The taxon the screen is about, with the extra fields fetchMatchTaxon asks
// for (ApiMatchTaxon in #4327)
const MATCH_TAXON = persistable( 48662, {
  conservation_status: { authority: "IUCN", iucn: 30, status: "VU" },
  taxon_photos: [{ photo: { hidden: false, id: 1, url: "https://example.com/1.jpg" } }],
  wikipedia_summary: "The monarch",
  wikipedia_url: "https://en.wikipedia.org/wiki/Monarch_butterfly",
} );

describe( "saveMatchTaxa", ( ) => {
  it( "saves the look-alikes' taxa", ( ) => {
    saveMatchTaxa( realm( ), [LOOK_ALIKE_TAXON] );
    const saved = realm( ).objectForPrimaryKey( "Taxon", LOOK_ALIKE_TAXON.id );
    expect( saved.name ).toEqual( LOOK_ALIKE_TAXON.name );
    expect( saved.preferred_common_name ).toEqual( LOOK_ALIKE_TAXON.preferred_common_name );
    expect( saved.default_photo.url ).toEqual( LOOK_ALIKE_TAXON.default_photo.url );
  } );

  it( "saves the taxon the screen is about, with Match's extra fields", ( ) => {
    saveMatchTaxa( realm( ), [MATCH_TAXON] );
    const saved = realm( ).objectForPrimaryKey( "Taxon", MATCH_TAXON.id );
    expect( saved.name ).toEqual( MATCH_TAXON.name );
    expect( saved.iconic_taxon_name ).toEqual( "Insecta" );
    expect( Array.from( saved.ancestor_ids ) ).toEqual( MATCH_TAXON.ancestor_ids );
    expect( saved.default_photo.url ).toEqual( MATCH_TAXON.default_photo.url );
  } );

  it( "updates a taxon that's already saved", ( ) => {
    saveMatchTaxa( realm( ), [persistable( 1, { preferred_common_name: "Old" } )] );
    saveMatchTaxa( realm( ), [persistable( 1, { preferred_common_name: "New" } )] );
    expect( realm( ).objectForPrimaryKey( "Taxon", 1 ).preferred_common_name ).toEqual( "New" );
  } );

  it( "doesn't throw when a taxon can't be saved", ( ) => {
    // Taxon.forUpdate refuses a taxon below the root without ancestors
    expect( ( ) => saveMatchTaxa( realm( ), [persistable( 2, { ancestor_ids: [] } )] ) )
      .not.toThrow( );
    expect( realm( ).objectForPrimaryKey( "Taxon", 2 ) ).toBeNull( );
  } );
} );
