/* eslint-disable i18next/no-literal-string */
// Every Match V2 module, with its real visibility rule and a labeled stub
// until its ticket replaces the Component. Some stubs keep the bare controls
// the requirement tests drive and read through test IDs, so the container's
// actions stay covered until the real modules land. Stubs aren't translated:
// they're only reachable behind the match_v2 flag
import calculateConfidence from "components/Match/calculateConfidence";
import IconicSuggestionsScroll from "components/Match/IconicSuggestions/IconicSuggestionsScroll";
import { Body3, Button } from "components/SharedComponents";
import { View } from "components/styledComponents";
import type { PropsWithChildren } from "react";
import React from "react";

import { useMatchV2 } from "./MatchV2Context";
import type { MatchV2Module, ModuleKey } from "./modules";
import type { MatchV2State } from "./types";

interface StubProps {
  moduleKey: ModuleKey;
}

const ModuleStub = ( { moduleKey, children }: PropsWithChildren<StubProps> ) => (
  <View
    testID={`MatchV2.module.${moduleKey}`}
    className="mx-5 p-3 gap-2 border border-dashed border-darkGrayDisabled rounded-lg"
  >
    <Body3>{moduleKey}</Body3>
    {children}
  </View>
);

const KindLine = ( ) => {
  const { state } = useMatchV2( );
  return (
    <Body3 testID="MatchV2.kind">
      {state.noIdReason
        ? `${state.kind} (${state.noIdReason})`
        : state.kind}
    </Body3>
  );
};

const HeaderStub = ( ) => {
  const { state } = useMatchV2( );
  const { match, taxon } = state;
  return (
    <ModuleStub moduleKey="header">
      <KindLine />
      {taxon && (
        <View testID={`MatchV2.taxon.${taxon.id}`}>
          <Body3>{taxon.name}</Body3>
          {match && (
            <Body3 testID="MatchV2.confidence">{`${calculateConfidence( match )}%`}</Body3>
          )}
        </View>
      )}
    </ModuleStub>
  );
};

const NoIdTooltipStub = ( ) => (
  <ModuleStub moduleKey="noIdTooltip">
    <KindLine />
  </ModuleStub>
);

const OtherMatchesStub = ( ) => {
  const { state, actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="otherMatches">
      {state.otherMatches.map( suggestion => {
        const { id, name } = suggestion.taxon;
        if ( id === undefined ) return null;
        return (
          <Button
            key={id}
            level="neutral"
            testID={`MatchV2.alternative.${id}`}
            text={`${name} ${calculateConfidence( suggestion )}%`}
            onPress={( ) => actions.chooseAlternative( id )}
          />
        );
      } )}
    </ModuleStub>
  );
};

const IconicPickerStub = ( ) => {
  const { state, actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="iconicPicker">
      {!state.isLoading && (
        <IconicSuggestionsScroll
          iconicTaxonChosen={state.selectedIconicTaxon}
          onIconicTaxonChosen={actions.selectIconicTaxon}
        />
      )}
    </ModuleStub>
  );
};

const LearnMoreStub = ( ) => {
  const { actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="learnMore">
      <Button
        level="primary"
        testID="MatchV2.learnMore"
        text="Learn more"
        onPress={( ) => actions.openTaxonDetails( )}
      />
    </ModuleStub>
  );
};

const YourObservationStub = ( ) => {
  const { state, observation, actions } = useMatchV2( );
  return (
    <ModuleStub moduleKey="yourObservation">
      {!observation.location && (
        <Button
          level="neutral"
          testID="MatchV2.addLocation"
          text="Add location"
          loading={state.isFetchingLocation}
          disabled={state.isFetchingLocation}
          onPress={actions.addLocation}
        />
      )}
    </ModuleStub>
  );
};

const isIdentified = ( state: MatchV2State ) => (
  state.kind === "species" || state.kind === "higherRank"
);

const stub = (
  moduleKey: ModuleKey,
  isVisible: MatchV2Module["isVisible"],
): MatchV2Module => ( {
  key: moduleKey,
  isVisible,
  Component: ( ) => <ModuleStub moduleKey={moduleKey} />,
} );

const always = ( ) => true;

const MODULES: Record<ModuleKey, MatchV2Module> = {
  // MOB-2016
  photos: stub( "photos", always ),
  // MOB-2017; no ID has no header in the design
  header: {
    key: "header",
    isVisible: state => state.kind !== "noId",
    Component: HeaderStub,
  },
  // MOB-2018
  higherRankPrompt: stub( "higherRankPrompt", state => state.kind === "higherRank" ),
  // MOB-2019; hidden in no ID, even when the AI had unconfident matches
  otherMatches: {
    key: "otherMatches",
    isVisible: state => state.kind !== "noId" && state.otherMatches.length > 0,
    Component: OtherMatchesStub,
  },
  // MOB-2020
  chooseOwnId: stub( "chooseOwnId", always ),
  // MOB-2021
  noIdTooltip: {
    key: "noIdTooltip",
    isVisible: state => state.kind === "noId",
    Component: NoIdTooltipStub,
  },
  // MOB-2022
  iconicPicker: {
    key: "iconicPicker",
    isVisible: state => state.kind === "noId",
    Component: IconicPickerStub,
  },
  // MOB-2021
  addMoreMedia: stub( "addMoreMedia", state => state.kind === "noId" ),
  // MOB-2023
  about: stub( "about", state => isIdentified( state ) && !state.isOffline ),
  // MOB-2024
  communityNotes: stub(
    "communityNotes",
    state => state.kind === "species" && !state.isOffline,
  ),
  // MOB-2025
  learnMore: {
    key: "learnMore",
    isVisible: state => isIdentified( state ) && !state.isOffline,
    Component: LearnMoreStub,
  },
  // MOB-2026; offline it shows a cached map or hides itself
  whereSeen: stub( "whereSeen", isIdentified ),
  // MOB-2027
  whenSeen: stub( "whenSeen", state => isIdentified( state ) && !state.isOffline ),
  // MOB-2028
  oftenMistaken: stub(
    "oftenMistaken",
    state => state.kind === "species" && !state.isOffline,
  ),
  // MOB-2029
  yourObservation: {
    key: "yourObservation",
    isVisible: always,
    Component: YourObservationStub,
  },
  // MOB-2043
  offlineBanner: stub( "offlineBanner", state => state.isOffline || state.serverFailed ),
};

export default MODULES;
