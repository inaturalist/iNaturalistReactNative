import { matchV2Fixture, NAMED_MATCH_V2_FIXTURES } from "components/Match/V2/fixtures";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import MatchV2Screen from "components/Match/V2/MatchV2Screen";
import type { MatchV2Actions } from "components/Match/V2/types";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import { Body3 } from "components/SharedComponents";
import { Pressable, ScrollView, View } from "components/styledComponents";
import React, { useMemo, useState } from "react";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";

const doNothing = ( ) => undefined;

const NOOP_ACTIONS: MatchV2Actions = {
  save: ( ) => Promise.resolve( ),
  discard: doNothing,
  goBack: doNothing,
  editObservation: doNothing,
  chooseAlternative: doNothing,
  requestIdTips: doNothing,
  selectIconicTaxon: doNothing,
  openTaxonSearch: doNothing,
  openTaxonDetails: doNothing,
  openMediaViewer: doNothing,
  addMedia: doNothing,
  addLocation: doNothing,
  openLocationPicker: doNothing,
  openDatePicker: doNothing,
  setCaptive: doNothing,
  retry: doNothing,
};

const MatchV2FixturesDemo = ( ) => {
  const [selected, setSelected] = useState( NAMED_MATCH_V2_FIXTURES[0] );
  const { state, observation } = useMemo(
    ( ) => matchV2Fixture( selected.options ),
    [selected],
  );
  const insets = useSafeAreaInsets( );
  // The screen expects to start under the status bar. Here it starts below
  // the fixture list, so it gets no top inset
  const insetsBelowFixtureList = useMemo( ( ) => ( { ...insets, top: 0 } ), [insets] );
  return (
    <View className="flex-1">
      <ScrollView horizontal className="grow-0 border-b border-lightGray">
        <View className="flex-row gap-2 p-2">
          {NAMED_MATCH_V2_FIXTURES.map( fixture => {
            const isSelected = fixture === selected;
            return (
              <Pressable
                key={fixture.name}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={( ) => setSelected( fixture )}
                className={isSelected
                  ? "px-3 py-2 rounded-full bg-inatGreen"
                  : "px-3 py-2 rounded-full bg-lightGray"}
              >
                <Body3 className={isSelected
                  ? "text-white"
                  : undefined}
                >
                  {fixture.name}
                </Body3>
              </Pressable>
            );
          } )}
        </View>
      </ScrollView>
      {/* Nothing fetched, so modules that need online data don't show */}
      <MatchV2Provider
        state={state}
        data={NO_MATCH_V2_DATA}
        observation={observation}
        actions={NOOP_ACTIONS}
      >
        <SafeAreaInsetsContext.Provider value={insetsBelowFixtureList}>
          <MatchV2Screen />
        </SafeAreaInsetsContext.Provider>
      </MatchV2Provider>
    </View>
  );
};

export default MatchV2FixturesDemo;
