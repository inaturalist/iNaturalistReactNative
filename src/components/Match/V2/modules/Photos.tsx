import PhotosSection from "components/Match/PhotosSection";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { View } from "components/styledComponents";
import React from "react";

import { always } from "./visibility";

// V1's PhotosSection, unchanged, with the props Match.tsx passes it taken
// from the V2 context. TODO(MOB-2016): the rest of the ticket; editing in the
// viewer and re-identifying after it are MOB-2117
const Photos = ( ) => {
  const { state, observation, actions } = useMatchV2( );
  return (
    // The stub's test ID, which MatchV2Screen's tests read
    <View testID="MatchV2.module.photos">
      <PhotosSection
        // state.match is unset for noId and userSelected, as V1 only passes
        // this with a top suggestion
        representativePhoto={state.match?.taxon?.representative_photo}
        taxon={state.taxon}
        obsPhotos={observation.photos.map( ( { uri } ) => ( { photo: { url: uri } } ) )}
        navToTaxonDetails={photo => actions.openTaxonDetails( { photo } )}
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
