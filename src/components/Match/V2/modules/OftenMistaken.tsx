// Look-alike species cards (MOB-2028), ported from Seek's SimilarSpecies card
import type { ApiSimilarSpecies } from "api/identifications";
import { fetchSimilarSpecies } from "api/identifications";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import ObsImage from "components/ObservationsFlashList/ObsImage";
import {
  ActivityIndicator,
  Body1,
  Body4,
  DisplayTaxonName,
  Heading3,
} from "components/SharedComponents";
import { Pressable, View } from "components/styledComponents";
import React, { useCallback } from "react";
import type { ListRenderItem } from "react-native";
import { FlatList } from "react-native";
import Photo from "realmModels/Photo";
import { accessibleTaxonName } from "sharedHelpers/taxon";
import {
  useAuthenticatedQuery,
  useCurrentUser,
  useTranslation,
} from "sharedHooks";

const CARD_WIDTH = 116;
const CARD_GAP = 12;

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
