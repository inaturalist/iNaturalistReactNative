import type { ApiPhoto, ApiTaxon } from "api/types";
import compact from "lodash/compact";
import React from "react";
import type { RealmPhoto, RealmTaxon } from "realmModels/types";

import PhotosLayout from "./PhotosLayout";

// Fields PhotosSection reads from each observation photo
interface ObsPhoto {
  photo?: {
    url?: string | null;
    localFilePath?: string | null;
  } | null;
}

interface Props {
  representativePhoto?: ApiPhoto;
  taxon?: ApiTaxon | RealmTaxon;
  obsPhotos: ObsPhoto[];
  navToTaxonDetails: ( photo: ApiPhoto | RealmPhoto ) => void;
  hideTaxonPhotos?: boolean;
  // Offers rotate and crop in the media viewer for photos not yet uploaded
  onEditPhoto?: ( uri: string, newLocalFilePath: string ) => void;
  onMediaViewerClosed?: ( ) => void;
}

const PhotosSection = ( {
  representativePhoto,
  taxon,
  obsPhotos,
  navToTaxonDetails,
  hideTaxonPhotos,
  onEditPhoto,
  onMediaViewerClosed,
}: Props ) => {
  const count = obsPhotos?.length || 0;
  const localTaxonPhotos = taxon?.taxonPhotos;

  const taxonPhotos = compact(
    localTaxonPhotos
      ? localTaxonPhotos.map( taxonPhoto => ( { ...taxonPhoto.photo } ) )
      : [taxon?.defaultPhoto],
  );
  // don't show the iconic taxon photo which is a mashup of 9 bestTaxonPhotos
  if ( taxon && "isIconic" in taxon && taxon.isIconic ) {
    taxonPhotos.splice( 0 );
  }

  // If the representative photo is already included in taxonPhotos, don't add it but move
  // it to the start of the list.
  let firstPhoto;
  if ( representativePhoto && taxonPhotos.some( photo => photo.id === representativePhoto.id ) ) {
    const repPhotoIndex = taxonPhotos.findIndex( photo => photo.id === representativePhoto.id );
    // The first photo to show is the realm version of the representative photo
    firstPhoto = taxonPhotos.splice( repPhotoIndex, 1 )[0];
  } else if ( representativePhoto ) {
    // This is possible because a representative photo can be from a different taxon, e.g. children
    // of common ancestors. In this case, the representative photo is not included in taxonPhotos.
    firstPhoto = { ...representativePhoto, isRepresentativeButOtherTaxon: true };
  }
  // Add the representative photo at the start of the list of taxon bestTaxonPhotos.
  const bestTaxonPhotos = compact( [
    firstPhoto,
    ...taxonPhotos,
  ] ).slice( 0, 3 );

  const observationPhotos = compact(
    obsPhotos
      ? obsPhotos.map( obsPhoto => obsPhoto.photo )
      : [],
  // TODO: at least according to our TS the display helpers that deal with urls do not accept null
  // which is probably an overstatement, they seem to have guards against falsey values but updating
  // them is more than I want to do in this PR, so mapping any null to undefined here
  ).map( photo => ( {
    url: photo.url ?? undefined,
    localFilePath: photo.localFilePath ?? undefined,
  } ) );

  return (
    <PhotosLayout
      observationPhotos={observationPhotos}
      taxonPhotos={bestTaxonPhotos}
      count={count}
      showTaxonPhotos={!hideTaxonPhotos}
      iconicTaxonName={taxon?.iconic_taxon_name}
      onTaxonPhotoPress={navToTaxonDetails}
      onEditPhoto={onEditPhoto}
      onMediaViewerClosed={onMediaViewerClosed}
    />
  );
};

export default PhotosSection;
