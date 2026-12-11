// MOB-2016: the photos module. Everything between the COPIED FROM V1 markers
// is copied unchanged from V1's src/components/Match/PhotosSection.tsx.
// Lines marked NEW are V2 wiring: they map useMatchV2( ) onto the props
// PhotosSection takes from Match.tsx, so the copied code reads the same names
import type { ApiPhoto } from "api/types";
import classnames from "classnames";
import { useMatchV2 } from "components/Match/V2/MatchV2Context"; // NEW
import type { MatchV2Module } from "components/Match/V2/modules"; // NEW
import MediaViewerModal from "components/MediaViewer/MediaViewerModal";
import {
  IconicTaxonIcon,
  PhotoCount,
} from "components/SharedComponents";
import {
  Image, Pressable, View,
} from "components/styledComponents";
import compact from "lodash/compact";
import React, { useEffect, useState } from "react";
import { Image as RNImage } from "react-native";
import Photo from "realmModels/Photo";
import type { RealmPhoto } from "realmModels/types";

import { always } from "./visibility"; // NEW

const Photos = ( ) => {
  // ---- NEW: V2 wiring, in place of PhotosSection's props ----
  const { state, observation, actions } = useMatchV2( );
  // V1 passes the representative photo only when there's a top suggestion;
  // state.match is unset for noId and userSelected, so this matches
  const representativePhoto: ApiPhoto | undefined = state.match?.taxon?.representative_photo;
  const { taxon } = state;
  // The copied code reads Realm observation photos; V2 has their display uris
  // in order, which the copied code reads through `photo.url`
  const obsPhotos: { photo: { url?: string; localFilePath?: string } }[] = observation.photos
    .map( ( { uri } ) => ( { photo: { url: uri } } ) );
  const navToTaxonDetails = ( photo: ApiPhoto | RealmPhoto ) => (
    actions.openTaxonDetails( { photo } )
  );
  // V1's Match screen never sets this; SavedMatch passes !isConnected (MOB-512).
  // TODO(MOB-2016): hide taxon photos offline, and for noId and userSelected
  const hideTaxonPhotos = false;
  // TODO(MOB-2117): photo editing in the viewer, and re-identifying after it
  const onEditPhoto = undefined;
  const onMediaViewerClosed: ( ( ) => void ) | undefined = undefined;
  // ---- end NEW ----

  // ---- COPIED FROM V1: PhotosSection.tsx, unchanged ----
  const [displayPortraitLayout, setDisplayPortraitLayout] = useState<boolean | null>( null );
  const [mediaViewerVisible, setMediaViewerVisible] = useState( false );

  const localTaxonPhotos = taxon?.taxonPhotos;
  const observationPhoto = obsPhotos?.[0]?.photo?.url
  || Photo.getLocalPhotoUri( obsPhotos?.[0]?.photo?.localFilePath );

  const taxonPhotos = compact(
    localTaxonPhotos
      ? localTaxonPhotos.map( taxonPhoto => ( { ...taxonPhoto.photo } ) )
      : [taxon?.defaultPhoto],
  );
  // don't show the iconic taxon photo which is a mashup of 9 bestTaxonPhotos
  if ( taxon?.isIconic ) {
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
  const taxonPhotosWithRepPhoto = compact( [
    firstPhoto,
    ...taxonPhotos,
  ] );
  const bestTaxonPhotos = taxonPhotosWithRepPhoto.slice( 0, 3 );

  const observationPhotos = compact(
    obsPhotos
      ? obsPhotos.map( obsPhoto => obsPhoto.photo )
      : [],
  );

  useEffect( ( ) => {
    const checkImageOrientation = async ( ) => {
      if ( observationPhoto ) {
        const imageDimensions = await RNImage.getSize( observationPhoto );
        if ( imageDimensions.width < imageDimensions.height ) {
          setDisplayPortraitLayout( true );
        } else {
          setDisplayPortraitLayout( false );
        }
      }
    };
    checkImageOrientation( );
  }, [observationPhoto] );

  const getLayoutClasses = ( ) => {
    // Basic layout: no taxon bestTaxonPhotos + obs photo a square
    let containerClass = "flex-row";
    let observationPhotoClass = "w-full h-full";
    let taxonPhotosContainerClass;
    let taxonPhotoClass;
    if ( !hideTaxonPhotos ) {
      // If there is only one taxon photo: obs photo a square,
      // taxon photo a square in the lower right corner of the obs photo
      if ( bestTaxonPhotos.length === 1 ) {
        containerClass = "flex-row relative";
        observationPhotoClass = "w-full h-full";
        taxonPhotosContainerClass = "absolute bottom-0 right-0 w-1/3 h-1/3";
        taxonPhotoClass = "w-full h-full border-l-[3px] border-t-[3px] border-white";
      }
      if ( bestTaxonPhotos.length > 1 ) {
        if ( displayPortraitLayout ) {
          containerClass = "flex-row";
          observationPhotoClass = "w-2/3 h-full pr-[3px]";
          if ( bestTaxonPhotos.length === 2 ) {
            taxonPhotosContainerClass = "flex-col w-1/3 h-full gap-y-[3px]";
            taxonPhotoClass = "w-full h-1/2";
          } else {
            taxonPhotosContainerClass = "flex-col w-1/3 h-full gap-y-[3px]";
            taxonPhotoClass = "w-full h-1/3";
          }
        } else {
          containerClass = "flex-col";
          observationPhotoClass = "w-full h-2/3 pb-[3px]";
          if ( bestTaxonPhotos.length === 2 ) {
            taxonPhotosContainerClass = "flex-row w-full h-1/3 gap-x-[3px]";
            taxonPhotoClass = "w-1/2 h-full";
          } else {
            taxonPhotosContainerClass = "flex-row w-full h-1/3 gap-x-[3px]";
            taxonPhotoClass = "w-1/3 h-full";
          }
        }
      }
    }
    return {
      containerClass,
      observationPhotoClass,
      taxonPhotosContainerClass,
      taxonPhotoClass,
    };
  };

  const layoutClasses = getLayoutClasses();

  const renderObservationPhoto = ( ) => (
    <Pressable
      accessibilityRole="button"
      onPress={() => setMediaViewerVisible( true )}
      accessibilityState={{ disabled: false }}
      className={classnames(
        "relative",
        layoutClasses?.observationPhotoClass,
      )}
    >
      <Image
        testID="MatchScreen.ObsPhoto"
        source={{ uri: Photo.displayLargePhoto( observationPhoto ) }}
        className="w-full h-full"
        accessibilityIgnoresInvertColors
      />
      {observationPhotos.length > 1 && (
        <View className="absolute bottom-5 left-5">
          <PhotoCount count={observationPhotos.length} />
        </View>
      )}

    </Pressable>
  );

  const renderTaxonPhotos = ( ) => (
    <View className={classnames(
      "flex",
      layoutClasses?.taxonPhotosContainerClass,
    )}
    >
      {bestTaxonPhotos.map( photo => (
        <Pressable
          accessibilityRole="button"
          onPress={() => navToTaxonDetails( photo )}
          accessibilityState={{ disabled: false }}
          key={photo.id}
          className={classnames(
            "relative",
            layoutClasses?.taxonPhotoClass,
          )}
        >
          <Image
            testID={`TaxonDetails.photo.${photo.id}`}
            className="w-full h-full"
            source={{
              uri: Photo.displayMediumPhoto( photo.url ),
            }}
            accessibilityIgnoresInvertColors
          />
        </Pressable>
      ) )}
    </View>
  );

  if ( observationPhotos.length === 0 ) {
    return (
      <View className="h-[390px]">
        <IconicTaxonIcon
          iconicTaxonName={taxon?.iconic_taxon_name}
          imageClassName={[
            "grow",
            "aspect-square",
            "bg-darkGray",
            "border-0",
          ]}
          white
          isBackground
          size={120}
        />
      </View>
    );
  }

  if ( displayPortraitLayout === null ) {
    return (
      <View className="h-[390px]" />
    );
  }

  return (
    <View className={classnames( "h-[390px] overflow-hidden", layoutClasses.containerClass )}>
      {renderObservationPhoto( )}
      {!hideTaxonPhotos && bestTaxonPhotos.length > 0 && renderTaxonPhotos( )}
      <MediaViewerModal
        showModal={mediaViewerVisible}
        onClose={( ) => {
          setMediaViewerVisible( false );
          onMediaViewerClosed?.( );
        }}
        onEditPhoto={onEditPhoto}
        uri={observationPhoto}
        photos={observationPhotos}
      />
    </View>
  );
  // ---- end COPIED FROM V1 ----
};

// NEW: the module contract (visibility unchanged from the stub). The wrapper
// keeps the stub's test ID, which MatchV2Screen's tests read
const PhotosModule = ( ) => (
  <View testID="MatchV2.module.photos">
    <Photos />
  </View>
);

const photosModule: MatchV2Module = {
  key: "photos",
  isVisible: always,
  Component: PhotosModule,
};

export default photosModule;
