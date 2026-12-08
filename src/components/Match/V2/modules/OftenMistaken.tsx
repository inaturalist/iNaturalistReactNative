// Look-alike species cards (MOB-2028), ported from Seek's SimilarSpecies card
import type { ApiSimilarSpecies } from "api/identifications";
import { fetchSimilarSpecies } from "api/identifications";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { ActivityIndicator, Heading3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React, { useCallback } from "react";
import type { ListRenderItem } from "react-native";
import { FlatList } from "react-native";
import { useAuthenticatedQuery, useTranslation } from "sharedHooks";

import SimilarSpeciesCard from "./SimilarSpeciesCard";

const CARD_GAP = 12;

const ItemSeparator = ( ) => <View style={{ width: CARD_GAP }} />;

const OftenMistaken = ( ) => {
  const { t } = useTranslation( );
  const { state, actions } = useMatchV2( );
  const taxonId = state.taxon?.id;

  const { data: similarSpecies, isLoading } = useAuthenticatedQuery(
    ["fetchSimilarSpecies", taxonId],
    optsWithAuth => fetchSimilarSpecies( { taxon_id: taxonId }, optsWithAuth ),
    { enabled: !!taxonId },
  );

  const openTaxonDetails = useCallback(
    ( id: number ) => actions.openTaxonDetails( { taxonId: id } ),
    [actions],
  );

  const renderItem: ListRenderItem<ApiSimilarSpecies> = useCallback( ( { item } ) => (
    <SimilarSpeciesCard similarSpecies={item} onPress={openTaxonDetails} />
  ), [openTaxonDetails] );

  const results = Array.isArray( similarSpecies )
    ? similarSpecies
    : [];

  // Nothing to compare against: the section would only be a heading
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
