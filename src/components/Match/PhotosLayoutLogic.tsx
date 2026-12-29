import compact from "lodash/compact";
import React from "react";

import type { PhotosLayoutObsPhoto, PhotosLayoutTaxonPhoto } from "./PhotosLayout";
import PhotosLayout from "./PhotosLayout";

interface Props<T extends PhotosLayoutTaxonPhoto> {
  observationPhotos: PhotosLayoutObsPhoto[];
  // Candidate reference photos; this wrapper orders and caps them for layout
  taxonPhotos: T[];
  representativePhoto?: T;
  count: number;
  showTaxonPhotos: boolean;
  iconicTaxonName?: string | null;
  onTaxonPhotoPress: ( photo: T ) => void;
  // Offers rotate and crop in the media viewer for photos not yet uploaded
  onEditPhoto?: ( uri: string, newLocalFilePath: string ) => void;
  onMediaViewerClosed?: ( ) => void;
  // Shows the add media button. Without it there is none
  onAddMedia?: ( ) => void;
}

// Orders taxon reference photos (representative first, max 3) then renders PhotosLayout
const PhotosLayoutLogic = <T extends PhotosLayoutTaxonPhoto>( {
  observationPhotos,
  taxonPhotos: candidateTaxonPhotos,
  representativePhoto,
  count,
  showTaxonPhotos,
  iconicTaxonName,
  onTaxonPhotoPress,
  onEditPhoto,
  onMediaViewerClosed,
  onAddMedia,
}: Props<T> ) => {
  const taxonPhotos = [...candidateTaxonPhotos];

  // If the representative photo is already included in taxonPhotos, don't add it but move
  // it to the start of the list.
  let firstPhoto;
  if ( representativePhoto && taxonPhotos.some( photo => photo.id === representativePhoto.id ) ) {
    const repPhotoIndex = taxonPhotos.findIndex( photo => photo.id === representativePhoto.id );
    // Prefer the list version (e.g. Realm) of the representative photo
    firstPhoto = taxonPhotos.splice( repPhotoIndex, 1 )[0];
  } else if ( representativePhoto ) {
    // Representative photo can be from a different taxon, e.g. children of common ancestors
    firstPhoto = { ...representativePhoto, isRepresentativeButOtherTaxon: true };
  }

  const bestTaxonPhotos = compact( [
    firstPhoto,
    ...taxonPhotos,
  ] ).slice( 0, 3 );

  return (
    <PhotosLayout
      observationPhotos={observationPhotos}
      taxonPhotos={bestTaxonPhotos}
      count={count}
      showTaxonPhotos={showTaxonPhotos}
      iconicTaxonName={iconicTaxonName}
      onTaxonPhotoPress={onTaxonPhotoPress}
      onEditPhoto={onEditPhoto}
      onMediaViewerClosed={onMediaViewerClosed}
      onAddMedia={onAddMedia}
    />
  );
};

export default PhotosLayoutLogic;
