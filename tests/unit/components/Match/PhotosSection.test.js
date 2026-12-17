import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import PhotosSection from "components/Match/PhotosSection";
import React from "react";
import factory from "tests/factory";
import { renderComponent } from "tests/helpers/render";

describe( "PhotosSection", () => {
  const mockNavToTaxonDetails = jest.fn();

  const defaultProps = {
    representativePhoto: { ...factory( "RemotePhoto" ), ...{ id: 4 } },
    obsPhotos: [factory( "LocalObservationPhoto" )],
    count: 1,
    navToTaxonDetails: mockNavToTaxonDetails,
    taxon: factory( "LocalTaxon", {
      taxonPhotos: [
        { photo: factory( "RemotePhoto", { id: 1 } ) },
        { photo: factory( "RemotePhoto", { id: 2 } ) },
        { photo: factory( "RemotePhoto", { id: 3 } ) },
      ],
    } ),
  };

  it( "displays the count when it is greater than 1", async () => {
    const multipleObsPhotos = [
      factory( "LocalObservationPhoto" ),
      factory( "LocalObservationPhoto" ),
      factory( "LocalObservationPhoto" ),
    ];

    renderComponent(
      <PhotosSection
        {...defaultProps}
        obsPhotos={multipleObsPhotos}
        count={3}
      />,
    );

    await waitFor( () => {
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible();
    } );
    expect( screen.getByText( "3" ) ).toBeVisible();
  } );

  it( "hides the count when it is 1 even if obsPhotos has more photos", async () => {
    const multipleObsPhotos = [
      factory( "LocalObservationPhoto" ),
      factory( "LocalObservationPhoto" ),
      factory( "LocalObservationPhoto" ),
    ];

    renderComponent(
      <PhotosSection
        {...defaultProps}
        obsPhotos={multipleObsPhotos}
        count={1}
      />,
    );

    await waitFor( () => {
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible();
    } );
    expect( screen.queryByTestId( "photo-count" ) ).toBeFalsy();
  } );

  it( "hides taxon photos when hideTaxonPhotos is true", async () => {
    renderComponent(
      <PhotosSection
        {...defaultProps}
        hideTaxonPhotos
      />,
    );

    await waitFor( () => {
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible();
    } );
    expect( screen.queryByTestId( "TaxonDetails.photo.1" ) ).toBeFalsy();
    expect( screen.queryByTestId( "TaxonDetails.photo.4" ) ).toBeFalsy();
  } );

  // Not working due to known bug: https://linear.app/inaturalist/issue/MOB-1069/taxon-photos-hidden-for-iconic-taxa-match-screens
  /* it( "does not render iconic taxon photos", async () => {
    renderComponent(
      <PhotosSection
        {...defaultProps}
        taxon={{ ...defaultProps.taxon, isIconic: true }}
      />
    );

    await waitFor( () => {
      expect( screen.getByTestId( "TaxonDetails.photo.2" ) ).toBeVisible();
    } );
    expect( screen.queryByTestId( "TaxonDetails.photo.1" ) ).toBeFalsy();
  } ); */

  it( "calls navToTaxonDetails prop when taxon photo is pressed", async () => {
    renderComponent(
      <PhotosSection
        {...defaultProps}
      />,
    );

    await waitFor( () => {
      expect( screen.getByTestId( "TaxonDetails.photo.4" ) ).toBeVisible();
    } );

    const photoButton = screen.getByTestId( "TaxonDetails.photo.4" );
    fireEvent.press( photoButton );

    expect( mockNavToTaxonDetails ).toHaveBeenCalled();
  } );

  it( "limits displayed taxon photos to maximum of 3", async () => {
    renderComponent(
      <PhotosSection
        {...defaultProps}
      />,
    );

    // Representative photo + 2 more = 3 total
    await waitFor( () => {
      expect( screen.getByTestId( "TaxonDetails.photo.4" ) ).toBeVisible();
    } );
    expect( screen.getByTestId( "TaxonDetails.photo.1" ) ).toBeVisible();
    expect( screen.getByTestId( "TaxonDetails.photo.2" ) ).toBeVisible();
    expect( screen.queryByTestId( "TaxonDetails.photo.3" ) ).toBeFalsy();
  } );

  it( "does not show the add-media control without onAddMedia", async () => {
    renderComponent(
      <PhotosSection
        {...defaultProps}
      />,
    );

    await waitFor( () => {
      expect( screen.getByTestId( "MatchScreen.ObsPhoto" ) ).toBeVisible();
    } );
    expect( screen.queryByTestId( "PhotosSection.addMedia" ) ).toBeFalsy();
  } );

  it( "calls onAddMedia without opening the media viewer", async () => {
    const onAddMedia = jest.fn();

    renderComponent(
      <PhotosSection
        {...defaultProps}
        onAddMedia={onAddMedia}
      />,
    );

    await waitFor( () => {
      expect( screen.getByTestId( "PhotosSection.addMedia" ) ).toBeVisible();
    } );
    fireEvent.press( screen.getByTestId( "PhotosSection.addMedia" ) );

    expect( onAddMedia ).toHaveBeenCalledTimes( 1 );
    expect( screen.queryByTestId( "MediaViewer" ) ).toBeFalsy();
  } );
} );
