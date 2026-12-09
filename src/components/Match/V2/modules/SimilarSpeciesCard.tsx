// One look-alike in Often mistaken for (MOB-2028)
import type { ApiSimilarSpecies } from "api/types";
import { tailwindFontBold } from "appConstants/fontFamilies";
import {
  Body4,
  DisplayTaxonName,
} from "components/SharedComponents";
import { Image, Pressable, View } from "components/styledComponents";
import React from "react";
import Photo from "realmModels/Photo";
import { useCurrentUser, useTranslation } from "sharedHooks";

const PHOTO_SIZE = 90;
// The photo, the card's 10px padding on each side and its 1px border
const CARD_WIDTH = PHOTO_SIZE + 2 * 10 + 2 * 1;

interface CardProps {
  similarSpecies: ApiSimilarSpecies;
  onPress: ( taxonId: number ) => void;
}

// The width is fixed and the height follows the names, which wrap (the common
// name up to DisplayTaxonName's 3 lines), so a card with a long name is taller
// than its neighbours
const SimilarSpeciesCard = ( { similarSpecies, onPress }: CardProps ) => {
  const { t } = useTranslation( );
  const currentUser = useCurrentUser( );
  const { taxon, count } = similarSpecies;
  const photoUri = Photo.displayMediumPhoto( taxon.default_photo?.url );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t( "Navigates-to-taxon-details" )}
      testID={`MatchV2.oftenMistaken.${taxon.id}`}
      onPress={( ) => onPress( taxon.id )}
      className="p-2.5 gap-1.5 bg-white rounded-[12px] border border-lightGray"
      style={{ width: CARD_WIDTH }}
    >
      <View>
        <Image
          source={photoUri
            ? { uri: photoUri }
            : undefined}
          className="h-[90px] w-[90px] rounded-[12px]"
          accessibilityIgnoresInvertColors
        />
        <View
          className={
            "absolute top-[5px] right-[5px] h-6 px-1.5 rounded-full bg-darkGray"
            + " items-center justify-center"
          }
        >
          <Body4 className={`text-white ${tailwindFontBold}`}>
            {t( "Intl-number", { val: count } )}
          </Body4>
        </View>
      </View>
      <DisplayTaxonName
        keyBase={`MatchV2.oftenMistaken.${taxon.id}`}
        taxon={taxon}
        scientificNameFirst={currentUser?.prefers_scientific_name_first}
        prefersCommonNames={currentUser?.prefers_common_names}
        layout="vertical"
        small
      />
    </Pressable>
  );
};

export default SimilarSpeciesCard;
