import type { ApiPhoto, ApiTaxon } from "api/types";
import compact from "lodash/compact";
import React from "react";
import type { RealmPhoto, RealmTaxon } from "realmModels/types";

import PhotosLayoutLogic from "./PhotosLayoutLogic";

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
  // don't show the iconic taxon photo which is a mashup of 9 photos
  if ( taxon && "isIconic" in taxon && taxon.isIconic ) {
    taxonPhotos.splice( 0 );
  }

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
    <PhotosLayoutLogic
      observationPhotos={observationPhotos}
      taxonPhotos={taxonPhotos}
      representativePhoto={representativePhoto}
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
