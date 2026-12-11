import type { ApiSuggestion, ApiTaxon } from "api/types";
import classnames from "classnames";
import calculateConfidence from "components/Match/calculateConfidence";
import {
  Body1,
  Body3,
  Body4,
  DisplayTaxonName,
  IconicTaxonIcon,
} from "components/SharedComponents";
import { Image, Pressable, View } from "components/styledComponents";
import React from "react";
import Photo from "realmModels/Photo";
import { accessibleTaxonName } from "sharedHelpers/taxon";
import { useCurrentUser, useTranslation } from "sharedHooks";

// The photo the AI scored against, else the taxon's own. A taxon stored on the
// device has its photo as `defaultPhoto`
export const getOtherMatchPhotoUrl = ( taxon: ApiTaxon ) => (
  taxon.representative_photo?.url
  || taxon.default_photo?.url
  || taxon.defaultPhoto?.url
);

interface Props {
  suggestion: ApiSuggestion;
  // False offline, where the card shows names and confidence only
  showPhoto: boolean;
  onPress: ( ) => void;
}

const OtherMatchCard = ( { suggestion, showPhoto, onPress }: Props ) => {
  const { t } = useTranslation( );
  const currentUser = useCurrentUser( );
  const { taxon } = suggestion;
  const photoUri = Photo.displayMediumPhoto( getOtherMatchPhotoUrl( taxon ) );
  const confidence = t( "X-percent-match", { count: calculateConfidence( suggestion ) } );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${accessibleTaxonName( taxon, currentUser, t )}, ${confidence}`}
      accessibilityHint={t( "Selects-this-suggestion-as-the-match" )}
      testID={`MatchV2.alternative.${taxon.id}`}
      onPress={onPress}
      className="w-[218px]"
    >
      {showPhoto && (
        <View
          testID={`MatchV2.alternative.${taxon.id}.photo`}
          className="h-[131px] rounded-t-[20px] overflow-hidden bg-lightGray"
        >
          {photoUri
            ? (
              <Image
                source={{ uri: photoUri }}
                className="w-full h-full"
                accessibilityIgnoresInvertColors
              />
            )
            : (
              // No photo to show, as when the on-device model answered
              // because the server failed
              <View className="flex-1 items-center justify-center">
                <IconicTaxonIcon iconicTaxonName={taxon.iconic_taxon_name} isBackground />
              </View>
            )}
        </View>
      )}
      <View
        className={classnames(
          "p-3 gap-[5px] bg-white border border-lightGray",
          showPhoto
            ? "rounded-b-[20px]"
            : "rounded-[20px]",
        )}
      >
        <DisplayTaxonName
          keyBase={`MatchV2.alternative.${taxon.id}`}
          taxon={taxon}
          topTextComponent={Body1}
          bottomTextComponent={Body3}
          underlineTopText
          scientificNameFirst={currentUser?.prefers_scientific_name_first}
          prefersCommonNames={currentUser?.prefers_common_names}
        />
        <Body4>{confidence}</Body4>
        {/* TODO(MOB-2075): show the top ID tip and its author's username here */}
      </View>
    </Pressable>
  );
};

export default OtherMatchCard;
