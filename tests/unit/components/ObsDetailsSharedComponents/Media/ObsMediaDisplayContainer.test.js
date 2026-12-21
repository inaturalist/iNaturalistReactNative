import { render, screen } from "@testing-library/react-native";
import ObsMediaDisplayContainer
  from "components/ObsDetailsSharedComponents/Media/ObsMediaDisplayContainer";
import React from "react";
import ObservationSound from "realmModels/ObservationSound";
import factory from "tests/factory";
import faker from "tests/helpers/faker";

jest.mock( "@react-navigation/native", () => ( {
  ...jest.requireActual( "@react-navigation/native" ),
  useFocusEffect: jest.fn( ),
} ) );

// List fetches request observation_sounds without the nested sound, so sync
// stores an observation sound whose sound has no file
const soundlessObservationSound = ( ) => ObservationSound.mapApiToRealm( {
  uuid: faker.string.uuid( ),
} );

const observationPhoto = ( ) => factory( "LocalObservationPhoto", {
  photo: {
    id: faker.number.int( ),
    url: faker.image.url( ),
  },
} );

describe( "ObsMediaDisplayContainer", ( ) => {
  it( "should show the no-evidence state when the only sound has no file", ( ) => {
    render(
      <ObsMediaDisplayContainer
        observation={{
          observationPhotos: [],
          observationSounds: [soundlessObservationSound( )],
        }}
      />,
    );
    expect(
      screen.getByLabelText( "This observation has no photos and no sounds." ),
    ).toBeVisible( );
    expect( screen.queryByLabelText( "Play" ) ).toBeNull( );
  } );

  it( "should not count a sound without a file alongside a photo", async ( ) => {
    render(
      <ObsMediaDisplayContainer
        observation={{
          observationPhotos: [observationPhoto( )],
          observationSounds: [soundlessObservationSound( )],
        }}
      />,
    );
    expect( await screen.findByTestId( "ObsMedia.photo" ) ).toBeVisible( );
    expect( screen.queryByTestId( "photo-count" ) ).toBeNull( );
  } );

  it( "should show a sound player for a sound with a file", ( ) => {
    render(
      <ObsMediaDisplayContainer
        observation={{
          observationPhotos: [],
          observationSounds: [factory( "RemoteObservationSound" )],
        }}
      />,
    );
    expect( screen.getByLabelText( "Play" ) ).toBeVisible( );
  } );

  it( "should show the no-evidence state when the only photo has no url", ( ) => {
    render(
      <ObsMediaDisplayContainer
        observation={{
          observationPhotos: [factory( "LocalObservationPhoto", {
            photo: { id: faker.number.int( ), url: null },
          } )],
          observationSounds: [],
        }}
      />,
    );
    expect(
      screen.getByLabelText( "This observation has no photos and no sounds." ),
    ).toBeVisible( );
    expect( screen.queryByTestId( "ObsMedia.photo" ) ).toBeNull( );
  } );

  it( "should keep a hidden photo that has no url", ( ) => {
    render(
      <ObsMediaDisplayContainer
        observation={{
          observationPhotos: [factory( "LocalObservationPhoto", {
            photo: { id: faker.number.int( ), url: null, hidden: true },
          } )],
          observationSounds: [],
        }}
      />,
    );
    expect( screen.getByText( "Content Hidden" ) ).toBeVisible( );
  } );
} );
