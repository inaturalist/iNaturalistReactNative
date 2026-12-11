import { fireEvent, render, screen } from "@testing-library/react-native";
import ObsImagePreview from "components/ObservationsFlashList/ObsImagePreview";
import React from "react";

const PHOTO_URL = "https://static.inaturalist.org/photos/1/square.jpg";

const renderTaxonPreview = ( ) => render(
  <ObsImagePreview
    isSmall
    white
    iconicTaxonName="Aves"
    source={{ uri: PHOTO_URL }}
    testID="TaxonPreview"
  />,
);

describe( "ObsImagePreview", ( ) => {
  it( "keeps a taxon placeholder's border until the photo has loaded", ( ) => {
    renderTaxonPreview( );
    expect( screen.getByTestId( "ObsImagePreview.placeholderBorder" ) ).toBeVisible( );
    fireEvent( screen.getByTestId( "ObsList.photo" ), "success" );
    expect( screen.queryByTestId( "ObsImagePreview.placeholderBorder" ) ).toBeNull( );
  } );

  it( "shows no border around an observation's photos", ( ) => {
    render(
      <ObsImagePreview
        isSmall
        obsPhotosCount={2}
        source={{ uri: PHOTO_URL }}
        testID="ObsPreview"
      />,
    );
    expect( screen.queryByTestId( "ObsImagePreview.placeholderBorder" ) ).toBeNull( );
  } );
} );
