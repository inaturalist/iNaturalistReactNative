import type { ApiTaxon } from "api/types";
import PhotosSection from "components/Match/PhotosSection";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { View } from "components/styledComponents";
import React from "react";

import { always } from "./visibility";

// Maps Match V2 context into PhotosSection. Reference photos come from the
// taxon request (snake_case) plus the suggestion's representative_photo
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

  const obsPhotos = observation.photos.map( photo => ( {
    photo: { url: photo.uri },
  } ) );

  // PhotosSection reads taxonPhotos / defaultPhoto (camelCase). The match
  // taxon request returns taxon_photos / default_photo
  let taxon: ApiTaxon | undefined;
  if ( showTaxonPhotos && matchTaxon ) {
    taxon = {
      taxonPhotos: matchTaxon.taxon_photos ?? undefined,
      defaultPhoto: matchTaxon.default_photo ?? undefined,
      iconic_taxon_name: matchTaxon.iconic_taxon_name
        ?? state.taxon?.iconic_taxon_name,
    };
  } else if ( state.taxon ) {
    taxon = { iconic_taxon_name: state.taxon.iconic_taxon_name };
  }

  return (
    <View testID="MatchV2.module.photos">
      <PhotosSection
        representativePhoto={state.match?.taxon?.representative_photo}
        taxon={taxon}
        obsPhotos={obsPhotos}
        count={observation.mediaCount}
        hideTaxonPhotos={!showTaxonPhotos}
        navToTaxonDetails={photo => actions.openTaxonDetails( { photo } )}
        onAddMedia={actions.addMedia}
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
