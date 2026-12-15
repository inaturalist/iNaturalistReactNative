// A map of where the taxon is observed, centered on the observation's pin.
// People can pan and zoom it in place, or expand it to the full-screen map
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import {
  Body3,
  DetailsMap,
  DisplayTaxonName,
  Heading2,
  Heading3,
  INatIcon,
  Map,
  Modal,
} from "components/SharedComponents";
import { Pressable, View } from "components/styledComponents";
import React, { useCallback, useMemo, useState } from "react";
import { I18nManager } from "react-native";
import { useTranslation } from "sharedHooks";
import { getShadow } from "styles/global";
import colors from "styles/tailwindColors";

import { isIdentified } from "./visibility";

const MODAL_STYLE = { margin: 0 };
const PILL_SHADOW = getShadow( );
// There's no right arrow in the icon font, so the up arrow turns toward the
// reading direction
const ARROW_STYLE = {
  transform: [{
    rotate: I18nManager.isRTL
      ? "-90deg"
      : "90deg",
  }],
};

const WhereSeen = ( ) => {
  const { t } = useTranslation( );
  const { state, observation } = useMatchV2( );
  const [showMapModal, setShowMapModal] = useState( false );
  const { location } = observation;
  const { taxon } = state;
  const taxonId = taxon?.id;

  // Map and DetailsMap center on and pin an observation's coordinates
  const pin = useMemo( ( ) => ( location
    ? { latitude: location.latitude, longitude: location.longitude }
    : null ), [location] );

  // The same observation grid as the maps on TaxonDetails and ObsDetails.
  // Strings because DetailsMap only takes strings
  const tileMapParams = useMemo( ( ) => ( taxonId
    ? { taxon_id: String( taxonId ), verifiable: "true" }
    : null ), [taxonId] );

  const openMap = useCallback( ( ) => setShowMapModal( true ), [] );
  const closeMap = useCallback( ( ) => setShowMapModal( false ), [] );

  // Without a location there's no pin and nowhere to center the map
  if ( !pin || !tileMapParams ) return null;

  return (
    <View testID="MatchV2.module.whereSeen" className="gap-[10px]">
      {/* Offline the map can still come from the map cache, but When it's
          seen, which this heading also covers, doesn't show */}
      {!state.isOffline && (
        <Heading3 className="mx-[15px]">{t( "Where-and-when-its-seen" )}</Heading3>
      )}
      {/* Map fills its parent, so the height goes on a wrapper, as in
          ObsDetails' MapSection */}
      <View className="h-[200px]">
        <Map
          testID="MatchV2.whereSeen.map"
          observation={pin}
          tileMapParams={tileMapParams}
          withObsTiles
        >
          {/* The pill's tap area is 44px high in the top right corner. The rest
              of the map pans and zooms */}
          <Pressable
            testID="MatchV2.whereSeen.expand"
            accessibilityRole="button"
            accessibilityLabel={t( "Expand-map" )}
            accessibilityHint={t( "Opens-full-screen-map" )}
            onPress={openMap}
            className="absolute top-0 right-0 h-[44px] px-2 justify-center"
          >
            <View
              className="flex-row items-center gap-1 bg-white rounded-full px-3 py-1"
              style={PILL_SHADOW}
            >
              <Body3>{t( "Expand-map" )}</Body3>
              <View style={ARROW_STYLE}>
                <INatIcon name="arrow-up" size={12} color={colors.darkGray} />
              </View>
            </View>
          </Pressable>
        </Map>
      </View>
      <Modal
        animationIn="fadeIn"
        animationOut="fadeOut"
        showModal={showMapModal}
        closeModal={closeMap}
        disableSwipeDirection
        style={MODAL_STYLE}
        modal={(
          <DetailsMap
            closeModal={closeMap}
            observation={pin}
            tileMapParams={tileMapParams}
            headerTitle={taxon && (
              <DisplayTaxonName
                taxon={taxon}
                topTextComponent={Heading2}
                bottomTextComponent={Body3}
              />
            )}
          />
        )}
      />
    </View>
  );
};

// MOB-2026. Shown offline too: the map can come from the map cache
const whereSeenModule: MatchV2Module = {
  key: "whereSeen",
  isVisible: isIdentified,
  Component: WhereSeen,
};

export default whereSeenModule;
