// Look-alike species cards (MOB-2028), ported from Seek's SimilarSpecies card
import type { ApiSimilarSpecies } from "api/types";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { ActivityIndicator, Heading3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React, { useCallback } from "react";
import type { ListRenderItem } from "react-native";
import { FlatList } from "react-native";
import { useTranslation } from "sharedHooks";

import SimilarSpeciesCard from "./SimilarSpeciesCard";

const CARD_GAP = 8;

const ItemSeparator = ( ) => <View style={{ width: CARD_GAP }} />;

const OftenMistaken = ( ) => {
  const { t } = useTranslation( );
  const { data, actions } = useMatchV2( );
  const { similarSpecies } = data;

  const openTaxonDetails = useCallback( ( id: number ) => {
    // TODO(MOB-2097): log match_action "open_lookalike" here with the card's
    // 1-based `position` (renderItem's index + 1), through useLogMatchAction
    actions.openTaxonDetails( { taxonId: id } );
  }, [actions] );

  const renderItem: ListRenderItem<ApiSimilarSpecies> = useCallback( ( { item } ) => (
    <SimilarSpeciesCard similarSpecies={item} onPress={openTaxonDetails} />
  ), [openTaxonDetails] );

  const isLoading = similarSpecies.status === "loading";
  const results = similarSpecies.data ?? [];

  // Nothing to compare against, or it didn't load: the section would only be
  // a heading
  if ( !isLoading && results.length === 0 ) return null;

  return (
    <View testID="MatchV2.module.oftenMistaken">
      <Heading3 className="mx-[15px] mb-2.5">{t( "Often-mistaken-for" )}</Heading3>
      {isLoading
        ? <ActivityIndicator size={40} />
        : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={results}
            keyExtractor={item => `similar-${item.taxon.id}`}
            renderItem={renderItem}
            ItemSeparatorComponent={ItemSeparator}
            // items-start keeps each card at its own height: a long name
            // makes its card taller without stretching the others
            contentContainerClassName="px-[15px] items-start"
            initialNumToRender={3}
          />
        )}
    </View>
  );
};

// MOB-2028: species only, online only
const oftenMistakenModule: MatchV2Module = {
  key: "oftenMistaken",
  isVisible: state => state.kind === "species" && !state.isOffline,
  Component: OftenMistaken,
};

export default oftenMistakenModule;
