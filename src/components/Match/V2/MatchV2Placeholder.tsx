/* eslint-disable i18next/no-literal-string */
// Stand-in body for Match V2 until the screen shell replaces it. Shows the
// shared state as plain text and offers each wired action as a button, so the
// container's view model can be exercised on a device and in the requirement
// tests. Not translated: only reachable behind the MatchV2 flag.
import calculateConfidence from "components/Match/calculateConfidence";
import IconicSuggestionsScroll from "components/Match/IconicSuggestions/IconicSuggestionsScroll";
import SaveDiscardButtons from "components/Match/SaveDiscardButtons";
import {
  Body3, Button, Heading4, ScrollViewWrapper,
} from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";

import { useMatchV2 } from "./MatchV2Context";

const MatchV2Placeholder = ( ) => {
  const { state, observation, actions } = useMatchV2( );
  const { match, taxon } = state;

  // No ID always asks for the group and never lists other matches, even when
  // the AI had some that weren't confident
  const isNoId = state.kind === "noId";

  return (
    <>
      <ScrollViewWrapper>
        <View className="p-5 gap-2">
          <Heading4>Match V2 placeholder</Heading4>
          <Body3 testID="MatchV2.kind">
            {state.noIdReason
              ? `${state.kind} (${state.noIdReason})`
              : state.kind}
          </Body3>
          {taxon && (
            <View testID={`MatchV2.taxon.${taxon.id}`}>
              <Body3>{taxon.name}</Body3>
              {match && (
                <Body3 testID="MatchV2.confidence">{`${calculateConfidence( match )}%`}</Body3>
              )}
            </View>
          )}
          <Body3>
            {[
              state.isOffline && "offline",
              state.usingOfflineSuggestions && "offline result",
              state.serverFailed && "server failed",
              state.isHuman && "human",
              state.hasMissingData && `missing: ${Object.entries( state.missing )
                .filter( ( [, isMissing] ) => isMissing )
                .map( ( [field] ) => field )
                .join( ", " )}`,
              state.startedWithMissingData && "started with missing data",
            ].filter( Boolean ).join( " · " )}
          </Body3>
          <Body3>
            {`${observation.photos.length} photos, ${observation.soundCount} sounds`}
          </Body3>
          {!isNoId && state.otherMatches.map( suggestion => {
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
          {taxon && !state.isOffline && (
            <Button
              level="primary"
              testID="MatchV2.learnMore"
              text="Learn more"
              onPress={( ) => actions.openTaxonDetails( )}
            />
          )}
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
          <Button
            level="neutral"
            testID="MatchV2.edit"
            text="Edit"
            onPress={actions.editObservation}
          />
        </View>
        {!state.isLoading && isNoId && (
          <IconicSuggestionsScroll
            iconicTaxonChosen={state.selectedIconicTaxon}
            onIconicTaxonChosen={actions.selectIconicTaxon}
          />
        )}
      </ScrollViewWrapper>
      <SaveDiscardButtons
        handlePress={action => (
          action === "save"
            ? actions.save( )
            : actions.discard( )
        )}
      />
    </>
  );
};

export default MatchV2Placeholder;
