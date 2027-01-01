import { renderHook } from "@testing-library/react-native";
import { photoLibraryPhotosPath } from "appConstants/paths";
import useLocationAfterAddedPhotos from "components/Match/useLocationAfterAddedPhotos";

const galleryPhoto = {
  originalPhotoUri: `${photoLibraryPhotosPath}/geotagged.jpg`,
};

const newObservation = overrides => ( {
  latitude: null,
  longitude: null,
  observationPhotos: [],
  ...overrides,
} );

const renderLocationHook = initialProps => renderHook(
  props => useLocationAfterAddedPhotos( props ),
  { initialProps },
);

describe( "useLocationAfterAddedPhotos", ( ) => {
  it( "does not change location on the first render", ( ) => {
    const setNeedLocation = jest.fn( );
    const setSuggestionLocation = jest.fn( );
    const setHasRefetchedSuggestions = jest.fn( );

    renderLocationHook( {
      observation: newObservation( ),
      photos: [],
      fetchingLocation: true,
      suggestionLatitude: null,
      setNeedLocation,
      setSuggestionLocation,
      setHasRefetchedSuggestions,
    } );

    expect( setNeedLocation ).not.toHaveBeenCalled( );
    expect( setSuggestionLocation ).not.toHaveBeenCalled( );
    expect( setHasRefetchedSuggestions ).not.toHaveBeenCalled( );
  } );

  it( "adopts a geotagged photo location when the photo list changes", ( ) => {
    const setNeedLocation = jest.fn( );
    const setSuggestionLocation = jest.fn( );
    const setHasRefetchedSuggestions = jest.fn( );
    const photos = [];
    const { rerender } = renderLocationHook( {
      observation: newObservation( { observationPhotos: photos } ),
      photos,
      fetchingLocation: true,
      suggestionLatitude: null,
      setNeedLocation,
      setSuggestionLocation,
      setHasRefetchedSuggestions,
    } );

    const nextPhotos = [galleryPhoto];
    rerender( {
      observation: newObservation( {
        latitude: 12,
        longitude: 34,
        observationPhotos: nextPhotos,
      } ),
      photos: nextPhotos,
      fetchingLocation: true,
      suggestionLatitude: null,
      setNeedLocation,
      setSuggestionLocation,
      setHasRefetchedSuggestions,
    } );

    expect( setNeedLocation ).toHaveBeenCalledWith( false );
    expect( setSuggestionLocation ).toHaveBeenCalledWith( { latitude: 12, longitude: 34 } );
    expect( setHasRefetchedSuggestions ).toHaveBeenCalledWith( true );
  } );

  it( "ignores a later observation location while the photo list is unchanged", ( ) => {
    const setNeedLocation = jest.fn( );
    const setSuggestionLocation = jest.fn( );
    const setHasRefetchedSuggestions = jest.fn( );
    const photos = [galleryPhoto];
    const { rerender } = renderLocationHook( {
      observation: newObservation( { observationPhotos: photos } ),
      photos,
      fetchingLocation: true,
      suggestionLatitude: null,
      setNeedLocation,
      setSuggestionLocation,
      setHasRefetchedSuggestions,
    } );

    rerender( {
      observation: newObservation( {
        latitude: 12,
        longitude: 34,
        observationPhotos: photos,
      } ),
      photos,
      fetchingLocation: true,
      suggestionLatitude: null,
      setNeedLocation,
      setSuggestionLocation,
      setHasRefetchedSuggestions,
    } );

    expect( setNeedLocation ).not.toHaveBeenCalled( );
    expect( setSuggestionLocation ).not.toHaveBeenCalled( );
    expect( setHasRefetchedSuggestions ).not.toHaveBeenCalled( );
  } );
} );
