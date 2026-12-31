import type { ApiSuggestion } from "api/types";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { View } from "components/styledComponents";
import React, { useCallback, useState } from "react";
import type { ListRenderItem, ViewToken } from "react-native";
import { FlatList } from "react-native";

import ChooseOwnIdButton from "./ChooseOwnIdButton";
import OtherMatchCard from "./OtherMatchCard";
import OtherMatchesRow from "./OtherMatchesRow";
import { isIdentified, showsOtherMatches } from "./visibility";

const CARD_GAP = 8;

const ItemSeparator = ( ) => <View style={{ width: CARD_GAP }} />;

// Cards passed in a fast swipe don't count as seen
const VIEWABILITY_CONFIG = {
  itemVisiblePercentThreshold: 30,
  minimumViewTime: 150,
};

const OtherMatchesList = ( ) => {
  const { state, data, actions } = useMatchV2( );
  const { isOffline, otherMatches } = state;
  const { idTips } = data;

  // Tips for the cards on screen and the one after them
  const onViewableItemsChanged = (
    { viewableItems }: { viewableItems: ViewToken<ApiSuggestion>[] },
  ) => {
    const indexes = viewableItems
      .map( ( { index } ) => index )
      .filter( index => index !== null );
    if ( indexes.length === 0 ) return;
    actions.requestIdTips(
      otherMatches
        .slice( Math.min( ...indexes ), Math.max( ...indexes ) + 2 )
        .map( ( { taxon } ) => taxon.id )
        .filter( id => id !== undefined ),
    );
  };

  // The row never gets shorter while it's open. A skeleton is as tall as the
  // longest tip, so what's below the row stays put as tips replace them
  const [tallest, setTallest] = useState( 0 );

  const renderItem: ListRenderItem<ApiSuggestion> = useCallback( ( { item } ) => {
    const { id } = item.taxon;
    if ( id === undefined ) return null;
    return (
      <OtherMatchCard
        suggestion={item}
        showPhoto={!isOffline}
        idTip={idTips[id]}
        onPress={( ) => actions.chooseAlternative( id )}
      />
    );
  }, [actions, idTips, isOffline] );

  return (
    <FlatList
      testID="MatchV2.otherMatchesList"
      horizontal
      data={otherMatches}
      keyExtractor={item => `other-match-${item.taxon.id}`}
      renderItem={renderItem}
      ItemSeparatorComponent={ItemSeparator}
      // items-start keeps each card at its own height once some have an
      // ID tip
      contentContainerClassName="px-[15px] pt-[12.5px] pb-[15px] items-start"
      contentContainerStyle={{ minHeight: tallest }}
      onContentSizeChange={( _width, height ) => setTallest(
        previous => Math.max( previous, height ),
      )}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={VIEWABILITY_CONFIG}
      initialNumToRender={3}
    />
  );
};

const OtherMatchesSection = ( ) => {
  const { state } = useMatchV2( );
  const { kind, isOffline, otherMatches } = state;
  // Open from the start only for a higher-rank match, where the person most
  // likely needs to compare
  const [isExpanded, setIsExpanded] = useState( kind === "higherRank" );

  return (
    <View testID="MatchV2.module.otherMatches" className="border-y border-lightGray">
      <OtherMatchesRow
        otherMatches={otherMatches}
        showThumbnails={!isOffline}
        isExpanded={isExpanded}
        onPress={( ) => setIsExpanded( expanded => !expanded )}
      />
      {isExpanded && (
        // Offline cards are shorter, so the row starts over at their height
        <OtherMatchesList key={`${isOffline}`} />
      )}
      {isExpanded && isIdentified( state ) && !state.isHuman && (
        <View className="pb-[15px]">
          <ChooseOwnIdButton />
        </View>
      )}
    </View>
  );
};

// Keyed on the taxon the screen is about and the kind of match, so choosing
// another match or their own ID starts the section over, open or closed for
// the new kind
const OtherMatches = ( ) => {
  const { state } = useMatchV2( );
  return <OtherMatchesSection key={`${state.kind}-${state.taxon?.id}`} />;
};

// MOB-2019
const otherMatchesModule: MatchV2Module = {
  key: "otherMatches",
  isVisible: showsOtherMatches,
  Component: OtherMatches,
};

export default otherMatchesModule;
