import classnames from "classnames";
import PhotoLibraryIcon from "components/Camera/Buttons/PhotoLibraryIcon";
import RotatableIconWrapper from "components/Camera/RotatableIconWrapper";
import { CloseButton } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import type { AnimatedStyle } from "react-native-reanimated";
import type { CapturePhotoSettings } from "react-native-vision-camera";

import CameraFlip from "./Buttons/CameraFlip";
import CameraTips from "./Buttons/CameraTips";
import Flash from "./Buttons/Flash";
import GreenCheckmark from "./Buttons/GreenCheckmark";
import Location from "./Buttons/Location";
import TakePhoto from "./Buttons/TakePhoto";
import Zoom from "./Buttons/Zoom";

// h-10/w-10 = 2.5rem = 40px. Written as the literal Tailwind scale class
// rather than an interpolated `h-[${CAMERA_BUTTON_DIM}px]` string: nativewind
// 4 compiles classes from a static scan of source text, so a template
// literal never matches anything in the compiled stylesheet and silently
// produces no style at all.
const checkmarkClasses = [
  "bg-inatGreen",
  "rounded-full",
  "h-10",
  "w-10",
  "justify-center",
  "items-center",
].join( " " );

const cameraOptionsClasses = [
  "bg-black/50",
  "h-10",
  "items-center",
  "justify-center",
  "rounded-full",
  "w-10",
].join( " " );

interface Props {
  handleZoomButtonPress: ( ) => void;
  disabled: boolean;
  disabledPhotoLibrary: boolean;
  flipCamera: ( ) => void;
  handleCheckmarkPress?: ( ) => void;
  handleClose?: ( ) => void;
  hasFlash?: boolean;
  hasPhotoLibraryButton?: boolean;
  photosTaken?: boolean;
  rotatableAnimatedStyle: AnimatedStyle;
  showPrediction?: boolean;
  showZoomButton: boolean;
  takePhoto: ( ) => Promise<void>;
  takePhotoOptions: CapturePhotoSettings;
  toggleFlash: ( ) => void;
  zoomTextValue: string;
  useLocation: boolean;
  toggleLocation: ( ) => void;
  isDefaultMode: boolean;
  completeSentinelFile: ( ) => Promise<void>;
}

// Empty space where a camera button should be so buttons don't jump around
// when they appear or disappear
const CameraButtonPlaceholder = ( { extraClassName }: { extraClassName?: string } ) => (
  <View
    accessibilityElementsHidden
    aria-hidden
    className={classnames(
      // "bg-deeppink",
      "w-10",
      "h-10",
      extraClassName,
    )}
  />
);

const TabletButtons = ( {
  handleZoomButtonPress,
  disabled,
  disabledPhotoLibrary,
  flipCamera,
  handleCheckmarkPress,
  handleClose,
  hasFlash,
  hasPhotoLibraryButton,
  photosTaken,
  rotatableAnimatedStyle,
  showPrediction,
  showZoomButton,
  takePhoto,
  takePhotoOptions,
  toggleFlash,
  zoomTextValue,
  useLocation,
  toggleLocation,
  isDefaultMode,
  completeSentinelFile,
}: Props ) => {
  const tabletCameraOptionsClasses = [
    "absolute",
    "items-center",
    "justify-center",
    "mr-5",
    "p-0",
    "right-0",
    "h-full",
  ];

  return (
    <View className={classnames( tabletCameraOptionsClasses )} pointerEvents="box-none">
      { photosTaken && <CameraButtonPlaceholder extraClassName="mb-[25px]" /> }
      <CameraTips
        rotatableAnimatedStyle={rotatableAnimatedStyle}
        cameraTipsClassName="m-0 mb-[25px]"
      />
      {!isDefaultMode && (
        <Location
          rotatableAnimatedStyle={rotatableAnimatedStyle}
          toggleLocation={toggleLocation}
          useLocation={useLocation}
        />
      )}
      {showZoomButton && (
        <Zoom
          handleZoomButtonPress={handleZoomButtonPress}
          zoomTextValue={zoomTextValue}
          rotatableAnimatedStyle={rotatableAnimatedStyle}
          zoomClassName="mb-[25px]"
        />
      )}
      <Flash
        toggleFlash={toggleFlash}
        hasFlash={hasFlash}
        takePhotoOptions={takePhotoOptions}
        rotatableAnimatedStyle={rotatableAnimatedStyle}
        flashClassName="m-0 mb-[25px]"
      />
      <CameraFlip
        flipCamera={flipCamera}
        cameraFlipClassName="m-0"
      />
      <View className="mt-[40px] mb-[40px]">
        <TakePhoto
          disabled={disabled}
          takePhoto={takePhoto}
          showPrediction={showPrediction}
        />
      </View>
      {photosTaken && (
        <RotatableIconWrapper
          rotatableAnimatedStyle={rotatableAnimatedStyle}
          containerClass={classnames( checkmarkClasses )}
        >
          <GreenCheckmark
            handleCheckmarkPress={handleCheckmarkPress || ( () => null )}
          />
        </RotatableIconWrapper>
      )}
      <View
        className={classnames(
          cameraOptionsClasses,
          { "mt-[25px]": photosTaken },
        )}
      >
        <CloseButton
          handleClose={handleClose}
          size={18}
        />
      </View>
      { hasFlash && <CameraButtonPlaceholder extraClassName="mt-[25px]" /> }
      { showZoomButton && <CameraButtonPlaceholder extraClassName="mt-[25px]" /> }
      { hasPhotoLibraryButton && (
        <View className="absolute bottom-6">
          <PhotoLibraryIcon
            rotatableAnimatedStyle={rotatableAnimatedStyle}
            disabled={disabledPhotoLibrary}
            completeSentinelFile={completeSentinelFile}
          />
        </View>
      ) }
    </View>
  );
};

export default TabletButtons;
