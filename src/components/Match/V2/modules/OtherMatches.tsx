import type { ApiSuggestion } from "api/types";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { View } from "components/styledComponents";
import React, { useCallback, useState } from "react";
import type { ListRenderItem } from "react-native";
import { FlatList } from "react-native";

import ChooseOwnIdButton from "./ChooseOwnIdButton";
import OtherMatchCard from "./OtherMatchCard";
import OtherMatchesRow from "./OtherMatchesRow";
import {
  isIdentified,
  otherMatchesStartOpen,
  showsOtherMatches,
} from "./visibility";

const CARD_GAP = 8;

const ItemSeparator = ( ) => <View style={{ width: CARD_GAP }} />;

const OtherMatchesSection = ( ) => {
  const { state, data, actions } = useMatchV2( );
  const { isOffline, otherMatches } = state;
  const { idTips } = data;
  const [isExpanded, setIsExpanded] = useState( otherMatchesStartOpen( state ) );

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

  const toggle = ( ) => {
    if ( !isExpanded ) actions.requestIdTips( );
    setIsExpanded( !isExpanded );
  };

  return (
    <View testID="MatchV2.module.otherMatches" className="border-y border-lightGray">
      <OtherMatchesRow
        otherMatches={otherMatches}
        showThumbnails={!isOffline}
        isExpanded={isExpanded}
        onPress={toggle}
      />
      {isExpanded && (
        <FlatList
          horizontal
          data={otherMatches}
          keyExtractor={item => `other-match-${item.taxon.id}`}
          renderItem={renderItem}
          ItemSeparatorComponent={ItemSeparator}
          // items-start keeps each card at its own height once some have an
          // ID tip
          contentContainerClassName="px-[15px] pt-[12.5px] pb-[15px] items-start"
          initialNumToRender={3}
        />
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
