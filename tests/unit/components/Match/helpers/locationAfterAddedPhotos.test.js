import { photoLibraryPhotosPath, rotatedOriginalPhotosPath } from "appConstants/paths";
import locationAfterAddedPhotos from "components/Match/helpers/locationAfterAddedPhotos";

const newObservation = overrides => ( {
  latitude: null,
  longitude: null,
  observationPhotos: [],
  ...overrides,
} );

const galleryPhoto = {
  originalPhotoUri: `${photoLibraryPhotosPath}/geotagged.jpg`,
};

const cameraPhoto = {
  originalPhotoUri: `${rotatedOriginalPhotosPath}/camera.jpg`,
};

describe( "locationAfterAddedPhotos", ( ) => {
  it( "adopts a geotagged gallery photo and stops GPS when suggestions had no location", ( ) => {
    expect( locationAfterAddedPhotos( {
      observation: newObservation( {
        latitude: 12,
        longitude: 34,
        observationPhotos: [galleryPhoto],
      } ),
      fetchingLocation: true,
      suggestionLatitude: null,
    } ) ).toEqual( {
      stopFetchingLocation: true,
      suggestionLocation: { latitude: 12, longitude: 34 },
    } );
  } );

  it( "leaves an existing suggestion location alone", ( ) => {
    expect( locationAfterAddedPhotos( {
      observation: newObservation( {
        latitude: 12,
        longitude: 34,
        observationPhotos: [galleryPhoto],
      } ),
      fetchingLocation: false,
      suggestionLatitude: 10,
    } ) ).toEqual( {
      stopFetchingLocation: false,
      suggestionLocation: null,
    } );
  } );

  it( "keeps fetching GPS when a camera photo still has no location", ( ) => {
    expect( locationAfterAddedPhotos( {
      observation: newObservation( {
        observationPhotos: [cameraPhoto],
      } ),
      fetchingLocation: true,
      suggestionLatitude: null,
    } ) ).toEqual( {
      stopFetchingLocation: false,
      suggestionLocation: null,
    } );
  } );
} );
