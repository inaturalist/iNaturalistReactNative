import classnames from "classnames";
import {
  DisplayTaxonName,
  IconicTaxonIcon,
} from "components/SharedComponents";
import { Image, Pressable, View } from "components/styledComponents";
import React, { useMemo } from "react";
import Photo from "realmModels/Photo";
import Taxon from "realmModels/Taxon";
import type { RealmTaxon } from "realmModels/types";
import { accessibleTaxonName } from "sharedHelpers/taxon";
import { useCurrentUser, useTranslation } from "sharedHooks";

interface Props {
  taxon: RealmTaxon;
  selected: boolean;
  // Offline the photos can't load, so the card is a pill with the group's icon
  isOffline: boolean;
  onPress: ( taxon: RealmTaxon ) => void;
}

const IconicPickerCard = ( {
  taxon, selected, isOffline, onPress,
}: Props ) => {
  const { t } = useTranslation( );
  const currentUser = useCurrentUser( );
  // A live Realm taxon exposes its photo as default_photo, not the defaultPhoto
  // its type declares, so read it through the plain-object mapping
  const photoUri = useMemo(
    ( ) => Photo.displayMediumPhoto( Taxon.mapRealmToPojo( taxon ).default_photo?.url ),
    [taxon],
  );

  const renderMedia = ( ) => {
    if ( isOffline ) {
      return <IconicTaxonIcon iconicTaxonName={taxon.name} isBackground size={22} />;
    }
    if ( photoUri ) {
      return (
        <Image
          testID={`MatchV2.iconicPicker.${taxon.id}.photo`}
          source={{ uri: photoUri }}
          className="h-[62px] w-[62px] rounded-lg"
          accessibilityIgnoresInvertColors
        />
      );
    }
    return (
      <View className="h-[62px] w-[62px] items-center justify-center">
        <IconicTaxonIcon iconicTaxonName={taxon.name} isBackground />
      </View>
    );
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibleTaxonName( taxon, currentUser, t )}
      accessibilityState={{ selected }}
      testID={`MatchV2.iconicPicker.${taxon.id}`}
      onPress={( ) => onPress( taxon )}
      className={classnames(
        "flex-row items-center gap-2.5 border-2 rounded-[10px]",
        // Figma's padding less the 2px border, which Figma draws inside the card
        // and React Native adds outside it
        isOffline
          ? "px-[13px] py-[9px]"
          : "p-2",
        selected
          ? "border-inatGreen bg-lightGreen"
          : "border-lightGray",
      )}
    >
      {renderMedia( )}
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
