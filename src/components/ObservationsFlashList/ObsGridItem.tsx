import type { ApiTaxon } from "api/types";
import { Body2, DisplayTaxonName } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React, { useMemo } from "react";
import type { ViewStyle } from "react-native";
import Photo from "realmModels/Photo";
import type { RealmTaxon } from "realmModels/types";
import type { UserPojo } from "realmModels/User";

import ObsImagePreview from "./ObsImagePreview";
import type { ObsUploadStatusObservation } from "./ObsUploadStatus";
import ObsUploadStatus from "./ObsUploadStatus";
import type { ObservationMedia } from "./util";
import {
  observationHasSound,
  photoCountFromObservation,
  photoFromObservation,
} from "./util";

interface ObsGridItemObservation extends ObsUploadStatusObservation {
  taxon?: RealmTaxon | ApiTaxon | null;
}

interface Props {
  currentUser: UserPojo | null;
  explore: boolean;
  height?: string;
  hideObsUploadStatus?: boolean;
  observation: ObsGridItemObservation & ObservationMedia;
  onUploadButtonPress: ( ) => void;
  style?: ViewStyle;
  queued: boolean;
  uploadProgress?: number;
  width?: string;
  testID?: string;
}

const ObsGridItem = ( {
  currentUser,
  explore,
  height = "w-[200px]",
  hideObsUploadStatus,
  observation,
  onUploadButtonPress,
  queued,
  style,
  uploadProgress,
  testID,
  width = "w-[200px]",
}: Props ) => {
  const displayTaxonName = useMemo( ( ) => (
    <DisplayTaxonName
      bottomTextComponent={Body2}
      color="text-white"
      ellipsizeCommonName
      keyBase={observation?.uuid}
      layout="vertical"
      prefersCommonNames={currentUser?.prefers_common_names}
      scientificNameFirst={currentUser?.prefers_scientific_name_first}
      showOneNameOnly
      taxon={observation?.taxon}
    />
  ), [
    currentUser?.prefers_common_names,
    currentUser?.prefers_scientific_name_first,
    observation?.taxon,
    observation?.uuid,
  ] );

  const photo = photoFromObservation( observation );

  return (
    <ObsImagePreview
      source={{
        uri: Photo.displayLocalOrRemoteMediumPhoto( photo ),
      }}
      width={width}
      height={height}
      style={style}
      obsPhotosCount={photoCountFromObservation( observation )}
      hasSound={observationHasSound( observation )}
      isMultiplePhotosTop
      testID={testID || `MyObservations.obsGridItem.${observation.uuid}`}
      useShortGradient={!explore}
      iconicTaxonName={observation.taxon?.iconic_taxon_name}
      white
    >
      <View className="absolute bottom-0 items-start p-2">
        {!hideObsUploadStatus && (
          <ObsUploadStatus
            classNameMargin="mb-1"
            explore={explore}
            layout="horizontal"
            observation={observation}
            onPress={onUploadButtonPress}
            queued={queued}
            progress={uploadProgress}
            white
          />
        )}
        {displayTaxonName}
      </View>
    </ObsImagePreview>
  );
};

export default ObsGridItem;
