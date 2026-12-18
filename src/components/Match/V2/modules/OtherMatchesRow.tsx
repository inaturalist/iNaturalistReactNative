import type { ApiSuggestion } from "api/types";
import {
  Body3,
  IconicTaxonIcon,
  INatIcon,
} from "components/SharedComponents";
import { Image, Pressable, View } from "components/styledComponents";
import React from "react";
import { useTranslation } from "sharedHooks";

import { getOtherMatchPhotoUrl } from "./OtherMatchCard";

const MAX_THUMBNAILS = 3;

const Thumbnail = ( { suggestion }: { suggestion: ApiSuggestion } ) => {
  const { taxon } = suggestion;
  const photoUrl = getOtherMatchPhotoUrl( taxon );
  return (
    <View
      testID={`MatchV2.otherMatchesRow.thumbnail.${taxon.id}`}
      className="w-[37px] h-[37px] rounded-[9px] border-[3px] border-white bg-white"
    >
      <View className="flex-1 rounded-[6px] overflow-hidden bg-lightGray">
        {photoUrl
          ? (
            <Image
              source={{ uri: photoUrl }}
              className="w-full h-full"
              accessibilityIgnoresInvertColors
            />
          )
          : (
            <View className="flex-1 items-center justify-center">
              <IconicTaxonIcon iconicTaxonName={taxon.iconic_taxon_name} isBackground size={16} />
            </View>
          )}
      </View>
    </View>
  );
};

interface Props {
  otherMatches: ApiSuggestion[];
  // False offline, where the row shows its label only
  showThumbnails: boolean;
  isExpanded: boolean;
  onPress: ( ) => void;
}

const OtherMatchesRow = ( {
  otherMatches,
  showThumbnails,
  isExpanded,
  onPress,
}: Props ) => {
  const { t } = useTranslation( );
  const label = t( "X-other-possible-matches", { count: otherMatches.length } );
  const thumbnailMatches = showThumbnails
    ? otherMatches.slice( 0, MAX_THUMBNAILS )
    : [];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t( "Toggles-the-section-open-or-closed" )}
      accessibilityState={{ expanded: isExpanded }}
      testID="MatchV2.otherMatchesRow"
      onPress={onPress}
      className="flex-row items-center justify-between px-[15px] py-[12.5px]"
    >
      <View className="flex-1 flex-row items-center gap-[11px]">
        {thumbnailMatches.length > 0 && (
          <View className="flex-row -m-[3px]">
            {thumbnailMatches.map( ( suggestion, index ) => (
              // Each overlaps the one after it, so the best match sits on top
              <View
                key={suggestion.taxon.id}
                className={index > 0
                  ? "-ml-[9px]"
                  : undefined}
                style={{ zIndex: thumbnailMatches.length - index }}
              >
                <Thumbnail suggestion={suggestion} />
              </View>
            ) )}
          </View>
        )}
        <Body3>{label}</Body3>
      </View>
      <INatIcon
        name={isExpanded
          ? "caret-up"
          : "caret-down"}
        size={10}
      />
    </Pressable>
  );
};

export default OtherMatchesRow;
