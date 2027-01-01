import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { photoUploadPath } from "appConstants/paths";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import photosModule from "components/Match/V2/modules/Photos";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";
import { Image } from "react-native";
import { renderComponent } from "tests/helpers/render";

const localPhotoUri = fileName => `file://${photoUploadPath}/${fileName}`;

const suggestion = ( id, rankLevel, overrides = {} ) => ( {
  combined_score: 90,
  taxon: {
    id,
    name: `Taxon ${id}`,
    rank_level: rankLevel,
    ...overrides,
  },
} );

const SPECIES = suggestion( 1, 10, {
  representative_photo: { id: 40, url: "https://example.com/rep.jpg" },
} );
const GENUS = suggestion( 2, 20, {
  representative_photo: { id: 40, url: "https://example.com/rep.jpg" },
} );

const observation = {
  uuid: "obs-1",
  photos: [{ uri: localPhotoUri( "obs.jpg" ) }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const matchTaxon = {
  id: 1,
  name: "Clintonia andrewsiana",
  rank: "species",
  rank_level: 10,
  ancestor_ids: [],
  iconic_taxon_name: "Plantae",
  preferred_common_name: null,
  default_photo: {
    attribution: "",
    hidden: false,
    id: 10,
    license_code: null,
    url: "https://example.com/default.jpg",
  },
  conservation_status: null,
  wikipedia_summary: null,
  wikipedia_url: null,
  taxon_photos: [
    { photo: { hidden: false, id: 1, url: "https://example.com/1.jpg" } },
    { photo: { hidden: false, id: 2, url: "https://example.com/2.jpg" } },
    { photo: { hidden: false, id: 3, url: "https://example.com/3.jpg" } },
    { photo: { hidden: false, id: 40, url: "https://example.com/rep.jpg" } },
  ],
};

const stateWith = overrides => deriveMatchState( {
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
} );

const taxonData = ( status, taxon ) => ( {
  ...NO_MATCH_V2_DATA,
  taxon: { status, data: taxon },
} );

const { Component: Photos } = photosModule;

const showPhotos = ( {
  stateOverrides = { match: SPECIES },
  observationOverrides = {},
  data = taxonData( "success", matchTaxon ),
  actions = {
    openTaxonDetails: jest.fn( ),
    addMedia: jest.fn( ),
  },
} = {} ) => {
  const obs = { ...observation, ...observationOverrides };
  return renderComponent(
    <MatchV2Provider
      state={stateWith( { observation: obs, ...stateOverrides } )}
      data={data}
      observation={obs}
      actions={actions}
    >
      <Photos />
    </MatchV2Provider>,
  );
};

beforeAll( async ( ) => {
  await initI18next( );
} );

beforeEach( ( ) => {
  jest.spyOn( Image, "getSize" ).mockResolvedValue( { width: 100, height: 200 } );
} );

describe( "Photos", ( ) => {
  it( "shows the representative photo then taxon photos, three at most", async ( ) => {
    showPhotos( );

    await waitFor( ( ) => {
      expect( screen.getByTestId( "TaxonDetails.photo.40" ) ).toBeVisible( );
    } );
    expect( screen.getByTestId( "TaxonDetails.photo.1" ) ).toBeVisible( );
    expect( screen.getByTestId( "TaxonDetails.photo.2" ) ).toBeVisible( );
    expect( screen.queryByTestId( "TaxonDetails.photo.3" ) ).toBeFalsy( );
  } );

  it( "opens taxon details when a reference photo is pressed", async ( ) => {
    const openTaxonDetails = jest.fn( );
    showPhotos( { actions: { openTaxonDetails } } );

    await waitFor( ( ) => {
      expect( screen.getByTestId( "TaxonDetails.photo.40" ) ).toBeVisible( );
    } );
    fireEvent.press( screen.getByTestId( "TaxonDetails.photo.40" ) );

    expect( openTaxonDetails ).toHaveBeenCalledWith(
      expect.objectContaining( { photo: expect.objectContaining( { id: 40 } ) } ),
    );
  } );

  it.each( [
    ["no ID", { }],
    ["user-selected ID", { userSelectedTaxon: SPECIES.taxon }],
    ["offline", { match: SPECIES, isOffline: true }],
  ] )( "hides reference photos when %s", async ( _label, stateOverrides ) => {
    showPhotos( { stateOverrides } );

    await waitFor( ( ) => {
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible( );
    } );
    expect( screen.queryByTestId( "TaxonDetails.photo.40" ) ).toBeFalsy( );
    expect( screen.queryByTestId( "TaxonDetails.photo.1" ) ).toBeFalsy( );
  } );

  it( "hides reference photos while the taxon is still loading", async ( ) => {
    showPhotos( {
      data: taxonData( "loading" ),
    } );

    await waitFor( ( ) => {
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible( );
    } );
    expect( screen.queryByTestId( "TaxonDetails.photo.40" ) ).toBeFalsy( );
  } );

  it( "shows reference photos for a higher-rank match", async ( ) => {
    showPhotos( {
      stateOverrides: { match: GENUS },
      data: taxonData( "success", { ...matchTaxon, id: 2, rank_level: 20 } ),
    } );

    await waitFor( ( ) => {
      expect( screen.getByTestId( "TaxonDetails.photo.40" ) ).toBeVisible( );
    } );
  } );

  it( "shows the media count when it is greater than 1", async ( ) => {
    showPhotos( {
      observationOverrides: {
        photos: [
          { uri: localPhotoUri( "obs1.jpg" ) },
          { uri: localPhotoUri( "obs2.jpg" ) },
        ],
        soundCount: 1,
        mediaCount: 3,
      },
    } );

    await waitFor( ( ) => {
      expect( screen.getByText( "3" ) ).toBeVisible( );
    } );
  } );

  it( "hides the media count for a single photo", async ( ) => {
    showPhotos( );

    await waitFor( ( ) => {
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible( );
    } );
    expect( screen.queryByTestId( "photo-count" ) ).toBeFalsy( );
  } );

  it.each( [
    ["portrait", { width: 100, height: 200 }],
    ["landscape", { width: 200, height: 100 }],
  ] )( "shows the add media button on a %s photo", async ( _label, dimensions ) => {
    jest.spyOn( Image, "getSize" ).mockResolvedValue( dimensions );
    showPhotos( );

    expect( await screen.findByTestId( "PhotosLayout.addMedia" ) ).toBeVisible( );
    expect( screen.getByTestId( "TaxonDetails.photo.40" ) ).toBeVisible( );
  } );

  it.each( [
    ["offline", { match: SPECIES, isOffline: true }],
    ["no ID", { }],
    ["user-selected ID", { userSelectedTaxon: SPECIES.taxon }],
  ] )( "shows the add media button when %s", async ( _label, stateOverrides ) => {
    showPhotos( { stateOverrides } );

    expect( await screen.findByTestId( "PhotosLayout.addMedia" ) ).toBeVisible( );
  } );

  it( "shows the add media button for a sound without photos", ( ) => {
    showPhotos( {
      stateOverrides: { },
      observationOverrides: { photos: [], soundCount: 1, mediaCount: 1 },
    } );

    expect( screen.getByTestId( "PhotosLayout.addMedia" ) ).toBeVisible( );
  } );

  it( "adds media without opening the media viewer", async ( ) => {
    const addMedia = jest.fn( );
    showPhotos( { actions: { openTaxonDetails: jest.fn( ), addMedia } } );

    fireEvent.press( await screen.findByRole( "button", { name: "Add evidence" } ) );

    expect( addMedia ).toHaveBeenCalledTimes( 1 );
    expect( screen.queryByTestId( "MediaViewer" ) ).toBeFalsy( );
  } );

  it( "opens the media viewer when the observation photo is pressed", async ( ) => {
    const addMedia = jest.fn( );
    showPhotos( { actions: { openTaxonDetails: jest.fn( ), addMedia } } );

    fireEvent.press( await screen.findByTestId( "MatchScreen.ObsPhoto" ) );

    expect( await screen.findByTestId( "MediaViewer" ) ).toBeVisible( );
    expect( addMedia ).not.toHaveBeenCalled( );
  } );

  it( "keeps the Match V2 photos test ID", async ( ) => {
    showPhotos( );
    await waitFor( ( ) => {
      expect( screen.getByTestId( "MatchV2.module.photos" ) ).toBeVisible( );
    } );
  } );
} );
