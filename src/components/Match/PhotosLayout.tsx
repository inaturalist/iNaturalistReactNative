import classnames from "classnames";
import MediaViewerModal from "components/MediaViewer/MediaViewerModal";
import {
  IconicTaxonIcon,
  PhotoCount,
} from "components/SharedComponents";
import {
  Image, Pressable, View,
} from "components/styledComponents";
import React, { useEffect, useState } from "react";
import { Image as RNImage } from "react-native";
import Photo from "realmModels/Photo";

import AddMediaButton from "./AddMediaButton";

export interface PhotosLayoutObsPhoto {
  url?: string;
  localFilePath?: string;
}

// Already ordered and capped; layout only places them
export interface PhotosLayoutTaxonPhoto {
  id?: number;
  url?: string;
}

interface Props<T extends PhotosLayoutTaxonPhoto> {
  observationPhotos: PhotosLayoutObsPhoto[];
  taxonPhotos: T[];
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

const PhotosLayout = <T extends PhotosLayoutTaxonPhoto>( {
  observationPhotos,
  taxonPhotos,
  count,
  showTaxonPhotos,
  iconicTaxonName,
  onTaxonPhotoPress,
  onEditPhoto,
  onMediaViewerClosed,
  onAddMedia,
}: Props<T> ) => {
  const [displayPortraitLayout, setDisplayPortraitLayout] = useState<boolean | null>( null );
  const [mediaViewerVisible, setMediaViewerVisible] = useState( false );

  const observationPhotoUri = observationPhotos[0]?.url
    || Photo.getLocalPhotoUri( observationPhotos[0]?.localFilePath )
    || undefined;

  useEffect( ( ) => {
    const checkImageOrientation = async ( ) => {
      if ( observationPhotoUri ) {
        const imageDimensions = await RNImage.getSize( observationPhotoUri );
        if ( imageDimensions.width < imageDimensions.height ) {
          setDisplayPortraitLayout( true );
        } else {
          setDisplayPortraitLayout( false );
        }
      }
    };
    checkImageOrientation( );
  }, [observationPhotoUri] );

  const getLayoutClasses = ( ) => {
    // Basic layout: no taxon photos + obs photo a square
    let containerClass = "flex-row";
    let observationPhotoClass = "w-full h-full";
    let taxonPhotosContainerClass;
    let taxonPhotoClass;
    if ( showTaxonPhotos ) {
      // If there is only one taxon photo: obs photo a square,
      // taxon photo a square in the lower right corner of the obs photo
      if ( taxonPhotos.length === 1 ) {
        containerClass = "flex-row relative";
        observationPhotoClass = "w-full h-full";
        taxonPhotosContainerClass = "absolute bottom-0 right-0 w-1/3 h-1/3";
        taxonPhotoClass = "w-full h-full border-l-[3px] border-t-[3px] border-white";
      }
      if ( taxonPhotos.length > 1 ) {
        if ( displayPortraitLayout ) {
          containerClass = "flex-row";
          observationPhotoClass = "w-2/3 h-full pr-[3px]";
          if ( taxonPhotos.length === 2 ) {
            taxonPhotosContainerClass = "flex-col w-1/3 h-full gap-y-[3px]";
            taxonPhotoClass = "w-full h-1/2";
          } else {
            taxonPhotosContainerClass = "flex-col w-1/3 h-full gap-y-[3px]";
            taxonPhotoClass = "w-full h-1/3";
          }
        } else {
          containerClass = "flex-col";
          observationPhotoClass = "w-full h-2/3 pb-[3px]";
          if ( taxonPhotos.length === 2 ) {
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

  const layoutClasses = getLayoutClasses( );

  // A single taxon photo covers the corner of the obs photo
  const cornerIsCovered = showTaxonPhotos
    && taxonPhotos.length === 1
    && observationPhotos.length > 0;

  // With the button's own padding, 20px from the corner like the media count
  const renderAddMediaButton = ( ) => onAddMedia && (
    <AddMediaButton
      className={classnames(
        "absolute bottom-[10px]",
        cornerIsCovered
          ? "right-1/3 mr-[10px]"
          : "right-[10px]",
      )}
      onPress={onAddMedia}
    />
  );

  const renderObservationPhoto = ( ) => (
    <View className={layoutClasses?.observationPhotoClass}>
      {/* Absolute children ignore padding, so this keeps the media count and
        button clear of the gap to the taxon photos. They're siblings because
        VoiceOver can't reach a button inside another */}
      <View className="relative w-full h-full">
        <Pressable
          accessibilityRole="button"
          onPress={( ) => setMediaViewerVisible( true )}
          accessibilityState={{ disabled: false }}
          className="w-full h-full"
        >
          <Image
            testID="MatchScreen.ObsPhoto"
            source={{ uri: Photo.displayLargePhoto( observationPhotoUri ) }}
            className="w-full h-full"
            accessibilityIgnoresInvertColors
          />
          {count > 1 && (
            <View className="absolute bottom-5 left-5">
              <PhotoCount count={count} />
            </View>
          )}
        </Pressable>
        {renderAddMediaButton( )}
      </View>
    </View>
  );

  const renderTaxonPhotos = ( ) => (
    <View className={classnames(
      "flex",
      layoutClasses?.taxonPhotosContainerClass,
    )}
    >
      {taxonPhotos.map( photo => (
        <Pressable
          accessibilityRole="button"
          onPress={( ) => onTaxonPhotoPress( photo )}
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
          iconicTaxonName={iconicTaxonName}
          imageClassName={[
            "grow",
            "bg-darkGray",
            "border-0",
          ]}
          white
          isBackground
          size={120}
        />
        {renderAddMediaButton( )}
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
      {showTaxonPhotos && taxonPhotos.length > 0 && renderTaxonPhotos( )}
      <MediaViewerModal
        showModal={mediaViewerVisible}
        onClose={( ) => {
          setMediaViewerVisible( false );
          onMediaViewerClosed?.( );
        }}
        onEditPhoto={onEditPhoto}
        uri={observationPhotoUri}
        photos={observationPhotos}
      />
    </View>
  );
};

export default PhotosLayout;
