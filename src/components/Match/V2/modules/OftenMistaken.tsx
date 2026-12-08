// Look-alike species cards (MOB-2028), ported from Seek's SimilarSpecies card
import type { ApiSimilarSpecies } from "api/types";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { useLogMatchAction } from "components/Match/V2/tracking";
import useSimilarSpeciesData from "components/Match/V2/useSimilarSpeciesData";
import { ActivityIndicator, Heading3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React, { useCallback } from "react";
import type { ListRenderItem } from "react-native";
import { FlatList } from "react-native";
import { useTranslation } from "sharedHooks";

import SimilarSpeciesCard from "./SimilarSpeciesCard";

const CARD_GAP = 12;

const ItemSeparator = ( ) => <View style={{ width: CARD_GAP }} />;

const OftenMistaken = ( ) => {
  const { t } = useTranslation( );
  const { state, actions } = useMatchV2( );
  // TODO(MOB-2079): `const { data } = useMatchV2( );` once useMatchV2Data lands
  const { data } = useSimilarSpeciesData( state );
  const { similarSpecies } = data;

  const logMatchAction = useLogMatchAction( );

  // `position` is the card's place in the list, starting at 1
  const openLookalike = useCallback( ( taxonId: number, position: number ) => {
    logMatchAction( "open_lookalike", { position } );
    actions.openTaxonDetails( { taxonId } );
  }, [actions, logMatchAction] );

  const renderItem: ListRenderItem<ApiSimilarSpecies> = useCallback( ( { item, index } ) => (
    <SimilarSpeciesCard
      similarSpecies={item}
      onPress={taxonId => openLookalike( taxonId, index + 1 )}
    />
  ), [openLookalike] );

  const isLoading = similarSpecies.status === "loading";
  const results = similarSpecies.data ?? [];

  // Nothing to compare against, or it didn't load: the section would only be
  // a heading
  if ( !isLoading && results.length === 0 ) return null;

  return (
    <View testID="MatchV2.module.oftenMistaken">
      <Heading3 className="mx-5 mb-3">{t( "Often-mistaken-for" )}</Heading3>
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
            contentContainerClassName="px-5"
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
