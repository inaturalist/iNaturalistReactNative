// One look-alike in Often mistaken for (MOB-2028)
import type { ApiSimilarSpecies } from "api/identifications";
import ObsImage from "components/ObservationsFlashList/ObsImage";
import {
  Body1,
  Body4,
  DisplayTaxonName,
} from "components/SharedComponents";
import { Pressable, View } from "components/styledComponents";
import React from "react";
import Photo from "realmModels/Photo";
import { accessibleTaxonName } from "sharedHelpers/taxon";
import { useCurrentUser, useTranslation } from "sharedHooks";

const CARD_WIDTH = 116;

interface CardProps {
  similarSpecies: ApiSimilarSpecies;
  onPress: ( taxonId: number ) => void;
}

const SimilarSpeciesCard = ( { similarSpecies, onPress }: CardProps ) => {
  const { t } = useTranslation( );
  const currentUser = useCurrentUser( );
  const { taxon, count } = similarSpecies;
  const photoUri = Photo.displayMediumPhoto( taxon.default_photo?.url );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        accessibleTaxonName( taxon, currentUser, t ),
        t( "Mistaken-for-each-other-count", { count } ),
      ].join( ", " )}
      accessibilityHint={t( "Navigates-to-taxon-details" )}
      testID={`MatchV2.oftenMistaken.${taxon.id}`}
      onPress={( ) => onPress( taxon.id )}
      className="p-3 bg-white rounded-2xl border border-lightGray"
      style={{ width: CARD_WIDTH + 24 }}
    >
      <View className="rounded-lg overflow-hidden" style={{ width: CARD_WIDTH }}>
        <ObsImage
          uri={photoUri
            ? { uri: photoUri }
            : undefined}
          iconicTaxonName={taxon.iconic_taxon_name}
        />
        <View
          className={
            "absolute top-2 right-2 min-w-[28px] h-7 px-2 rounded-full bg-darkGray"
            + " items-center justify-center"
          }
        >
          <Body4 className="text-white">{t( "Intl-number", { val: count } )}</Body4>
        </View>
      </View>
      <View className="mt-3">
        <DisplayTaxonName
          keyBase={`MatchV2.oftenMistaken.${taxon.id}`}
          taxon={taxon}
          scientificNameFirst={currentUser?.prefers_scientific_name_first}
          prefersCommonNames={currentUser?.prefers_common_names}
          layout="vertical"
          topTextComponent={Body1}
        />
      </View>
    </Pressable>
  );
};

export default SimilarSpeciesCard;
