import classnames from "classnames";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import type { MatchV2State } from "components/Match/V2/types";
import { Heading3 } from "components/SharedComponents";
import { ICONIC_TAXA } from "components/SharedComponents/IconicTaxonChooser";
import { ScrollView, View } from "components/styledComponents";
import { RealmContext } from "providers/contexts";
import React, { useMemo } from "react";
import type { RealmTaxon } from "realmModels/types";
import { useTranslation } from "sharedHooks";

import IconicPickerCard from "./IconicPickerCard";

const { useRealm } = RealmContext;

// The iconic taxa saved on the device, in the order of Explore's iconic taxon
// chooser. They're saved whenever the app is online (useIconicTaxa), so an install
// that has never been online will have none. Read once per visit, so the cards
// get the same taxa on every render
const useOrderedIconicTaxa = ( ): RealmTaxon[] => {
  const realm = useRealm( );
  return useMemo( ( ) => {
    const iconicTaxa = realm.objects<RealmTaxon>( "Taxon" ).filtered( "isIconic = true" );
    return ICONIC_TAXA.flatMap( name => {
      const iconicTaxon = iconicTaxa.find( taxon => taxon.name?.toLowerCase( ) === name );
      return iconicTaxon
        ? [iconicTaxon]
        : [];
    } );
  }, [realm] );
};

const IconicPicker = ( ) => {
  const { t } = useTranslation( );
  const { state, actions } = useMatchV2( );
  const iconicTaxa = useOrderedIconicTaxa( );
  // Nothing to pick from, and no taxon IDs to save
  if ( iconicTaxa.length === 0 ) return null;
  return (
    <View testID="MatchV2.module.iconicPicker" className="gap-2.5">
      <Heading3 className="mx-[15px]">{t( "What-group-is-this-in" )}</Heading3>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName={classnames(
          "px-[15px]",
          state.isOffline
            ? "gap-2"
            : "gap-[15px]",
        )}
      >
        {iconicTaxa.map( taxon => (
          <IconicPickerCard
            key={taxon.id}
            taxon={taxon}
            selected={state.selectedIconicTaxon?.id === taxon.id}
            isOffline={state.isOffline}
            onPress={actions.selectIconicTaxon}
          />
        ) )}
      </ScrollView>
    </View>
  );
};

// Shown with the no-ID tooltip: once the AI has answered, for a sound or for
// no results. The not-confident case will come in MOB-2072
const isVisible = ( state: MatchV2State ) => state.kind === "noId"
  && ( state.noIdReason === "soundOnly" || state.noIdReason === "noResults" );

// MOB-2022
const iconicPickerModule: MatchV2Module = {
  key: "iconicPicker",
  isVisible,
  Component: IconicPicker,
};

export default iconicPickerModule;
