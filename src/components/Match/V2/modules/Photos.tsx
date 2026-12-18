import PhotosLayout from "components/Match/PhotosLayout";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { View } from "components/styledComponents";
import compact from "lodash/compact";
import React from "react";

import { always } from "./visibility";

// Match V2 logic container: derives display props for PhotosLayout from
// context. Reference photos come from the taxon request (snake_case) plus
// the suggestion's representative_photo
const Photos = ( ) => {
  const {
    state, data, observation, actions,
  } = useMatchV2( );
  const matchTaxon = data.taxon.status === "success"
    ? data.taxon.data
    : undefined;
  const showTaxonPhotos = ( state.kind === "species" || state.kind === "higherRank" )
    && !state.isOffline
    && !!matchTaxon;

  const observationPhotos = observation.photos.map( photo => ( {
    url: photo.uri,
  } ) );

  const representativePhoto = state.match?.taxon?.representative_photo;
  const localTaxonPhotos = matchTaxon?.taxon_photos;
  const taxonPhotos = compact(
    localTaxonPhotos
      ? localTaxonPhotos.map( taxonPhoto => ( { ...taxonPhoto.photo } ) )
      : [matchTaxon?.default_photo],
  );

  // If the representative photo is already included in taxonPhotos, don't add it but move
  // it to the start of the list.
  let firstPhoto;
  if ( representativePhoto && taxonPhotos.some( photo => photo.id === representativePhoto.id ) ) {
    const repPhotoIndex = taxonPhotos.findIndex( photo => photo.id === representativePhoto.id );
    firstPhoto = taxonPhotos.splice( repPhotoIndex, 1 )[0];
  } else if ( representativePhoto ) {
    // Representative photo can be from a different taxon (e.g. children of common ancestors)
    firstPhoto = { ...representativePhoto, isRepresentativeButOtherTaxon: true };
  }
  const bestTaxonPhotos = compact( [
    firstPhoto,
    ...taxonPhotos,
  ] ).slice( 0, 3 );

  const iconicTaxonName = matchTaxon?.iconic_taxon_name
    ?? state.taxon?.iconic_taxon_name;

  return (
    <View testID="MatchV2.module.photos">
      <PhotosLayout
        observationPhotos={observationPhotos}
        taxonPhotos={bestTaxonPhotos}
        count={observation.mediaCount}
        showTaxonPhotos={showTaxonPhotos}
        iconicTaxonName={iconicTaxonName}
        onTaxonPhotoPress={photo => actions.openTaxonDetails( { photo } )}
      />
    </View>
  );
};

// MOB-2016
const photosModule: MatchV2Module = {
  key: "photos",
  isVisible: always,
  Component: Photos,
};

export default photosModule;
