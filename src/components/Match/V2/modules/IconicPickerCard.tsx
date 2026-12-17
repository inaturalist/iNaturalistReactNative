import classnames from "classnames";
import {
  DisplayTaxonName,
  IconicTaxonIcon,
} from "components/SharedComponents";
import { Image, Pressable, View } from "components/styledComponents";
import React from "react";
import Photo from "realmModels/Photo";
import Taxon from "realmModels/Taxon";
import type { RealmTaxon } from "realmModels/types";
import { accessibleTaxonName } from "sharedHelpers/taxon";
import { useCurrentUser, useTranslation } from "sharedHooks";

interface Props {
  taxon: RealmTaxon;
  selected: boolean;
  onPress: ( taxon: RealmTaxon ) => void;
}

const IconicPickerCard = ( { taxon, selected, onPress }: Props ) => {
  const { t } = useTranslation( );
  const currentUser = useCurrentUser( );
  // A live Realm taxon exposes its photo as default_photo, not the defaultPhoto
  // its type declares, so read it through the plain-object mapping
  const photoUri = Photo.displayMediumPhoto( Taxon.mapRealmToPojo( taxon ).default_photo?.url );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibleTaxonName( taxon, currentUser, t )}
      accessibilityState={{ selected }}
      testID={`MatchV2.iconicPicker.${taxon.id}`}
      onPress={( ) => onPress( taxon )}
      className={classnames(
        "flex-row items-center gap-2.5 p-2 border-2 rounded-[10px]",
        selected
          ? "border-inatGreen bg-lightGreen"
          : "border-lightGray",
      )}
    >
      {photoUri
        ? (
          <Image
            testID={`MatchV2.iconicPicker.${taxon.id}.photo`}
            source={{ uri: photoUri }}
            className="h-[62px] w-[62px] rounded-lg"
            accessibilityIgnoresInvertColors
          />
        )
        : (
          <View className="h-[62px] w-[62px] items-center justify-center">
            <IconicTaxonIcon iconicTaxonName={taxon.name} isBackground />
          </View>
        )}
      <DisplayTaxonName
        keyBase={`MatchV2.iconicPicker.${taxon.id}`}
        taxon={taxon}
        scientificNameFirst={currentUser?.prefers_scientific_name_first}
        prefersCommonNames={currentUser?.prefers_common_names}
        showOneNameOnly
        underlineTopText
      />
    </Pressable>
  );
};

export default IconicPickerCard;
