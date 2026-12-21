import { render, screen, waitFor } from "@testing-library/react-native";
import ObsMedia from "components/ObsDetailsSharedComponents/Media/ObsMedia";
import compact from "lodash/compact";
import React from "react";
import factory from "tests/factory";
import faker from "tests/helpers/faker";

const mockObservation = factory( "LocalObservation", {
  created_at: "2022-11-27T19:07:41-08:00",
  time_observed_at: "2023-12-14T21:07:41-09:30",
  observationPhotos: [
    factory( "LocalObservationPhoto", {
      photo: {
        id: faker.number.int( ),
        attribution: faker.lorem.sentence( ),
        licenseCode: "cc-by-nc",
        url: faker.image.url( ),
      },
    } ),
  ],
} );

const mockPhotos = compact(
  Array.from( mockObservation.observationPhotos ).map( op => op.photo ),
);

const expectedImageSource = [
  {
    height: 75,
    uri: mockObservation.observationPhotos[0].photo.url,
    width: 75,
  },
  {
    height: 240,
    uri: mockObservation.observationPhotos[0].photo.url,
    width: 240,
  }, {
    height: 500,
    uri: mockObservation.observationPhotos[0].photo.url,
    width: 500,
  },
  {
    height: 1024,
    uri: mockObservation.observationPhotos[0].photo.url,
    width: 1024,
  },
];

describe( "ObsMedia", () => {
  // it.todo( "should not have accessibility errors" );
  // it( "should not have accessibility errors", async () => {
  //   const ObsMedia = <ObsMedia photos={mockPhotos} />;
  //   expect( ObsMedia ).toBeAccessible( );
  // } );

  it( "should show photo with given url", async () => {
    render( <ObsMedia photos={mockPhotos} tablet={false} /> );
    const photo = await screen.findByTestId( "ObsMedia.photo" );
    await waitFor( () => {
      expect( photo.props.source ).toStrictEqual( expectedImageSource );
    } );
  } );

  it( "should not render a sound without a file as a slide", ( ) => {
    const sound = factory( "RemoteSound", { file_url: null, hidden: false } );
    render( <ObsMedia photos={[]} sounds={[sound]} tablet={false} /> );
    expect( screen.queryByLabelText( "Play" ) ).toBeNull( );
    expect( screen.queryByTestId( "ObsMedia.photo" ) ).toBeNull( );
  } );

  it( "should not show carousel dots for a photo and a sound without a file", async ( ) => {
    const sound = factory( "RemoteSound", { file_url: null, hidden: false } );
    render( <ObsMedia photos={mockPhotos} sounds={[sound]} tablet={false} /> );
    expect( await screen.findByTestId( "ObsMedia.photo" ) ).toBeVisible( );
    expect( screen.queryByTestId( "ObsMedia.carouselDots" ) ).toBeNull( );
  } );

  it( "should not show a sound without a file on tablet", async ( ) => {
    const sound = factory( "RemoteSound", { file_url: null, hidden: false } );
    render( <ObsMedia photos={mockPhotos} sounds={[sound]} tablet /> );
    // MasonryLayout only renders items once its layout effect has run
    expect( await screen.findByTestId( "ObsMedia.photo" ) ).toBeVisible( );
    expect( screen.queryByLabelText( "Play" ) ).toBeNull( );
  } );

  it( "should show photo with given url on tablet", async () => {
    render( <ObsMedia photos={mockPhotos} tablet /> );
    const photo = await screen.findByTestId( "ObsMedia.photo" );
    await waitFor( () => {
      expect( photo.props.source ).toStrictEqual( expectedImageSource );
    } );
  } );
} );
