import PhotosLayoutLogic from "components/Match/PhotosLayoutLogic";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { View } from "components/styledComponents";
import compact from "lodash/compact";
import React from "react";

import { always } from "./visibility";

// Match V2 logic container: derives display props from context. Reference
// photos come from the taxon request (snake_case) plus representative_photo
const Photos = ( ) => {
  const {
    state, data, observation, actions,
  } = useMatchV2( );
  const matchTaxon = data.taxon.data;
  const showTaxonPhotos = ( state.kind === "species" || state.kind === "higherRank" )
    && !state.isOffline
    && !!matchTaxon;

  const localTaxonPhotos = matchTaxon?.taxon_photos;
  const taxonPhotos = compact(
    localTaxonPhotos
      ? localTaxonPhotos.map( taxonPhoto => ( { ...taxonPhoto.photo } ) )
      : [matchTaxon?.default_photo],
  );

  const iconicTaxonName = matchTaxon?.iconic_taxon_name
    ?? state.taxon?.iconic_taxon_name;

  const observationPhotos = observation.photos.map( photo => ( {
    localFilePath: photo.uri,
  } ) );

  return (
    <View testID="MatchV2.module.photos">
      <PhotosLayoutLogic
        observationPhotos={observationPhotos}
        taxonPhotos={taxonPhotos}
        representativePhoto={state.match?.taxon?.representative_photo}
        count={observation.mediaCount}
        showTaxonPhotos={showTaxonPhotos}
        iconicTaxonName={iconicTaxonName}
        onTaxonPhotoPress={photo => actions.openTaxonDetails( { photo } )}
        onAddMedia={actions.addMedia}
      />
    </View>
  );
};

const photosModule: MatchV2Module = {
  key: "photos",
  isVisible: always,
  Component: Photos,
};

export default photosModule;
