// The V1 PhotosSection tests, with the props supplied through MatchV2Provider
// (MOB-2016)
import { fireEvent, render, screen } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import photos from "components/Match/V2/modules/Photos";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import React from "react";
import factory from "tests/factory";

const Photos = photos.Component;

const taxon = factory( "LocalTaxon", {
  id: 1,
  rank_level: 10,
  representative_photo: { ...factory( "RemotePhoto" ), id: 4 },
  taxonPhotos: [
    { photo: factory( "RemotePhoto", { id: 1 } ) },
    { photo: factory( "RemotePhoto", { id: 2 } ) },
    { photo: factory( "RemotePhoto", { id: 3 } ) },
  ],
} );

const observationWith = photoCount => {
  const observationPhotos = Array.from(
    { length: photoCount },
    ( ) => factory( "LocalObservationPhoto" ),
  );
  return {
    uuid: "obs-1",
    photos: observationPhotos.map( ( { photo } ) => ( { uri: photo.url } ) ),
    observationPhotos,
    soundCount: 0,
    mediaCount: photoCount,
    location: null,
    observedOn: null,
    captive: false,
  };
};

const showPhotos = ( { photoCount = 1, actions = { openTaxonDetails: jest.fn( ) } } = {} ) => {
  const observation = observationWith( photoCount );
  const state = deriveMatchState( {
    observation,
    match: { combined_score: 95, taxon },
    otherMatches: [],
    isLoading: false,
    isOffline: false,
    usingOfflineSuggestions: false,
    serverFailed: false,
    isFetchingLocation: false,
    startedWithMissingData: false,
  } );
  render(
    <MatchV2Provider
      state={state}
      data={NO_MATCH_V2_DATA}
      observation={observation}
      actions={actions}
    >
      <Photos />
    </MatchV2Provider>,
  );
  return actions;
};

describe( "Match V2 photos module", ( ) => {
  it( "displays photo count when multiple observation photos exist", async ( ) => {
    showPhotos( { photoCount: 3 } );
    expect( await screen.findByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible( );
    expect( screen.getByText( "3" ) ).toBeVisible( );
  } );

  it( "opens taxon details with the pressed taxon photo", async ( ) => {
    const actions = showPhotos( );
    fireEvent.press( await screen.findByTestId( "TaxonDetails.photo.4" ) );
    expect( actions.openTaxonDetails ).toHaveBeenCalledWith( {
      photo: expect.objectContaining( { id: 4 } ),
    } );
  } );

  it( "limits displayed taxon photos to maximum of 3", async ( ) => {
    showPhotos( );
    // Representative photo + 2 more = 3 total
    expect( await screen.findByTestId( "TaxonDetails.photo.4" ) ).toBeVisible( );
    expect( screen.getByTestId( "TaxonDetails.photo.1" ) ).toBeVisible( );
    expect( screen.getByTestId( "TaxonDetails.photo.2" ) ).toBeVisible( );
    expect( screen.queryByTestId( "TaxonDetails.photo.3" ) ).toBeNull( );
  } );
} );
