import type { ArgumentArray } from "classnames";
import classNames from "classnames";
import { INatIcon, PhotoCount } from "components/SharedComponents";
import { LinearGradient, View } from "components/styledComponents";
import type { PropsWithChildren } from "react";
import React, { useState } from "react";
import type { ViewStyle } from "react-native";
import { getShadow } from "styles/global";
import colors from "styles/tailwindColors";

import ObsImage from "./ObsImage";

const ICON_DROP_SHADOW = getShadow( {
  offsetHeight: 1,
  shadowOpacity: 1,
  shadowRadius: 1,
} );

const GradientOverlay = ( { useShortGradient }: { useShortGradient?: boolean } ) => {
  if ( useShortGradient ) {
    return (
      <LinearGradient
        colors={["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0.6) 100%)"]}
        className="absolute w-full h-full"
        start={{ x: 0, y: 0.5 }}
        end={{ x: 0, y: 1 }}
      />
    );
  }
  return (
    <LinearGradient
      colors={["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0.5) 100%)"]}
      className="absolute w-full h-full"
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 0.75 }}
    />
  );
};

interface PhotoCountProps {
  obsPhotosCount: number; // file-local use enforces non-null
  isSmall?: boolean;
  isMultiplePhotosTop?: boolean;
}
const ObsImagePreviewPhotoCount = (
  { obsPhotosCount, isMultiplePhotosTop, isSmall }: PhotoCountProps,
) => {
  if ( isSmall ) {
    return (
      <View
        className={classNames(
          "absolute",
          "right-1",
          isMultiplePhotosTop
            ? "top-1"
            : "bottom-1",
        )}
        style={ICON_DROP_SHADOW}
      >
        <INatIcon name="photos-outline" color={colors.white} size={16} />
      </View>
    );
  }

  return (
    <View
      className={classNames(
        "absolute",
        "right-0",
        "p-2",
        isMultiplePhotosTop
          ? "top-0"
          : "bottom-0",
      )}
      style={ICON_DROP_SHADOW}
    >
      { obsPhotosCount !== 0
          && <PhotoCount count={obsPhotosCount} /> }
    </View>
  );
};

const SoundIcon = ( { isSmall }: { isSmall?: boolean } ) => {
  if ( isSmall ) {
    return (
      <View
        className="absolute left-1 bottom-1"
        style={ICON_DROP_SHADOW}
      >
        <INatIcon name="sound" color={colors.white} size={16} />
      </View>
    );
  }

  return (
    <View
      className={classNames( "absolute left-0 top-0 p-1", {
        "p-2": !isSmall,
      } )}
      style={ICON_DROP_SHADOW}
    >
      <INatIcon name="sound" color={colors.white} size={18} />
    </View>
  );
};

interface Props extends PropsWithChildren {
  className?: string;
  hasSound?: boolean;
  height?: string;
  hidePhotoCount?: boolean;
  iconicTaxonName?: string;
  isBackground?: boolean;
  isMultiplePhotosTop?: boolean;
  isSmall?: boolean;
  obsPhotosCount?: number;
  opaque?: boolean;
  selectable?: boolean;
  selected?: boolean;
  source?: {
    uri: string | null;
  };
  style?: ViewStyle;
  testID?: string;
  useShortGradient?: boolean;
  white?: boolean;
  width?: string;
  hideGradientOverlay?: boolean;
}

const ObsImagePreview = ( {
  children,
  className,
  hasSound = false,
  height = "h-[62px]",
  hidePhotoCount,
  iconicTaxonName,
  isBackground = true,
  isMultiplePhotosTop = false,
  isSmall = false,
  obsPhotosCount = 0,
  opaque = false,
  selectable = false,
  selected = false,
  source,
  style,
  testID,
  useShortGradient,
  white = false,
  width = "w-[62px]",
  hideGradientOverlay = false,
}: Props ) => {
  const borderRadius = isSmall
    ? "rounded-lg"
    : "rounded-2xl";

  const imageClassNames: ArgumentArray = [
    "max-h-[210px]",
    "overflow-hidden",
    "relative",
    borderRadius,
    height,
    className,
    width,
  ];

  const shouldRenderPhotoCount = !hidePhotoCount && obsPhotosCount > 1;

  const shouldRenderGradient = !hideGradientOverlay && !isSmall;

  // A small preview with no observation photos shows a taxon photo. Keep the
  // placeholder's border until the photo has loaded: without it, a white icon
  // over the AI camera's feed is hard to see while the photo downloads. The
  // border is drawn over the preview because changing the container's border
  // when the photo loads makes the preview vanish on Android
  const isTaxonPreview = isSmall && obsPhotosCount === 0;
  const [loadedUri, setLoadedUri] = useState<string>( );
  const showPlaceholderBorder = isTaxonPreview
    && ( !source?.uri || loadedUri !== source.uri );
  const roundedClassName = className?.split( " " ).find( name => name.startsWith( "rounded" ) )
    ?? borderRadius;

  let content;

  if ( isTaxonPreview ) {
    imageClassNames.push( "justify-center", "items-center" );
  }

  if ( isSmall && obsPhotosCount === 0 && hasSound ) {
    content = <INatIcon name="sound" color={colors.darkGray} size={24} />;
  } else {
    content = (
      <>
        <ObsImage
          uri={source}
          opaque={opaque}
          iconicTaxonName={iconicTaxonName}
          onLoad={isTaxonPreview
            ? setLoadedUri
            : undefined}
          white={white}
          isBackground={isBackground}
          iconicTaxonIconSize={
            isSmall
              ? 22
              : 100
          }
        />
        {shouldRenderGradient && <GradientOverlay useShortGradient={useShortGradient} />}
        {selectable && (
          <View
            className={classNames(
              "flex items-center justify-center",
              "rounded-full",
              "absolute m-2.5 right-0",
              {
                "bg-white": selected,
                "w-[24px] h-[24px]": selected,
                "w-[24px] h-[24px] border-2 border-white": !selected,
              },
            )}
            style={ICON_DROP_SHADOW}
          >
            {selected && (
              <INatIcon name="checkmark" color={colors.darkGray} size={12} />
            )}
          </View>
        )}
        {shouldRenderPhotoCount && (
          <ObsImagePreviewPhotoCount
            isMultiplePhotosTop={isMultiplePhotosTop}
            isSmall={isSmall}
            obsPhotosCount={obsPhotosCount}
          />
        )}
        {hasSound && <SoundIcon isSmall={isSmall} />}
        {children}
      </>
    );
  }

  return (
    <View
      className={classNames( imageClassNames )}
      style={style}
      testID={testID}
    >
      {content}
      {showPlaceholderBorder && (
        <View
          className={classNames(
            "absolute w-full h-full border-2",
            roundedClassName,
            { "border-white": white },
          )}
          testID="ObsImagePreview.placeholderBorder"
        />
      )}
    </View>
  );
};

export default ObsImagePreview;
