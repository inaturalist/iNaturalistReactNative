// A map of where the taxon is observed, centered on the observation's pin.
// People can expand it to the full-screen map
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import MapSection from "components/ObsDetailsDefaultMode/MapSection/MapSection";
import { Heading3 } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React, { useMemo } from "react";
import { useCurrentUser, useTranslation } from "sharedHooks";

import { isIdentified } from "./visibility";

const WhereSeen = ( ) => {
  const { t } = useTranslation( );
  const { state, observation } = useMatchV2( );
  const currentUser = useCurrentUser( );
  const { location } = observation;
  const { taxon } = state;

  // MapSection wants latitude / longitude on the observation, not nested
  const mapObservation = useMemo( ( ) => ( location
    ? {
      latitude: location.latitude,
      longitude: location.longitude,
      placeGuess: location.placeGuess,
      user: { id: currentUser?.id ?? 0 },
    }
    : null ), [location, currentUser?.id] );

  // Without a location there's no pin and nowhere to center the map
  if ( !mapObservation || !taxon?.id ) return null;

  return (
    <View testID="MatchV2.module.whereSeen" className="gap-[10px]">
      {/* Offline the map can still come from the map cache, but When it's
          seen, which this heading also covers, doesn't show */}
      {!state.isOffline && (
        <Heading3 className="mx-[15px]">{t( "Where-and-when-its-seen" )}</Heading3>
      )}
      <MapSection
        observation={mapObservation}
        taxon={taxon}
        showExpandPill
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
