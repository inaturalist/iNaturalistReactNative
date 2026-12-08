// Look-alike species cards (MOB-2028), ported from Seek's SimilarSpecies card
import { fetchSimilarSpecies } from "api/identifications";
import type { ApiSimilarSpecies } from "api/types";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { ActivityIndicator, Heading3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import { RealmContext } from "providers/contexts";
import React, { useCallback } from "react";
import type { ListRenderItem } from "react-native";
import { FlatList } from "react-native";
import type Realm from "realm";
import { UpdateMode } from "realm";
import Taxon from "realmModels/Taxon";
import { log } from "sharedHelpers/logger";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import { useAuthenticatedQuery, useTranslation } from "sharedHooks";

import SimilarSpeciesCard from "./SimilarSpeciesCard";

const { useRealm } = RealmContext;

const logger = log.extend( "OftenMistaken" );

const CARD_GAP = 12;

// We already have this taxon info, so store it now instead of waiting for
// useTaxon to fetch it when a card is tapped. It's only a cache, so a failure
// here shouldn't throw away the look-alikes
const saveTaxaToRealm = ( realm: Realm, similarSpecies: ApiSimilarSpecies[] ) => {
  try {
    safeRealmWrite( realm, ( ) => {
      similarSpecies.forEach( ( { taxon } ) => {
        const remoteTaxon = Taxon.mapApiToRealm( taxon, realm );
        realm.create( "Taxon", Taxon.forUpdate( remoteTaxon ), UpdateMode.Modified );
      } );
    }, "saving remote taxon from OftenMistaken" );
  } catch ( saveError ) {
    logger.error( "Failed to save similar species taxa", saveError );
  }
};

const ItemSeparator = ( ) => <View style={{ width: CARD_GAP }} />;

const OftenMistaken = ( ) => {
  const { t } = useTranslation( );
  const realm = useRealm( );
  const { state, actions } = useMatchV2( );
  const taxonId = state.taxon?.id;

  const { data: similarSpecies, isLoading } = useAuthenticatedQuery(
    ["fetchSimilarSpecies", taxonId],
    async optsWithAuth => {
      const results = await fetchSimilarSpecies( { taxon_id: taxonId }, optsWithAuth );
      if ( Array.isArray( results ) ) saveTaxaToRealm( realm, results );
      return results;
    },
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
