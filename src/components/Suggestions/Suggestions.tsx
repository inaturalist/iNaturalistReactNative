import type { ApiTaxon } from "api/types";
import {
  Body1,
  Heading4,
} from "components/SharedComponents";
import { ScreenShell } from "components/SharedComponents/ViewWrapper";
import { View } from "components/styledComponents";
import type { ComponentProps } from "react";
import React, { useCallback, useMemo } from "react";
import type { SectionListData, SectionListRenderItem } from "react-native";
import { SectionList } from "react-native";
import type { RealmTaxon } from "realmModels/types";
import { useTranslation } from "sharedHooks";
import type { TopSuggestionType, UseSuggestionsSuggestion } from "sharedHooks/useSuggestions/types";

import useObservers from "./hooks/useObservers";
import Suggestion from "./Suggestion";
import SuggestionsEmpty from "./SuggestionsEmpty";
import SuggestionsFooter from "./SuggestionsFooter";
import SuggestionsHeader from "./SuggestionsHeader";

interface Props {
  debugData: ComponentProps<typeof SuggestionsFooter>["debugData"];
  handleSkip: ( ) => void;
  hideLocationToggleButton: boolean;
  hideSkip?: boolean;
  improveWithLocationButtonOnPress: () => void;
  improveWithLocationButtonOnPress: ( ) => void;
  isLoading: boolean;
  shouldUseEvidenceLocation: boolean;
  onCropPhoto?: ( ) => void;
  onPressPhoto: ( uri: string ) => void;
  onTaxonChosen: ( taxon?: RealmTaxon | ApiTaxon ) => void;
  photoUris: string[];
  reloadSuggestions: ( ) => void;
  selectedPhotoUri: string;
  showImproveWithLocationButton: boolean;
  suggestions: {
    topSuggestion: UseSuggestionsSuggestion | undefined;
    topSuggestionType: TopSuggestionType;
    otherSuggestions: UseSuggestionsSuggestion[];
  };
  toggleLocation: ( options: { showLocation: boolean } ) => void;
  urlWillCrashOffline: boolean;
  usingOfflineSuggestions: boolean;
}

const Suggestions = ( {
  debugData,
  handleSkip,
  hideLocationToggleButton,
  hideSkip,
  improveWithLocationButtonOnPress,
  isLoading,
  shouldUseEvidenceLocation,
  onCropPhoto,
  onPressPhoto,
  onTaxonChosen,
  photoUris,
  reloadSuggestions,
  selectedPhotoUri,
  showImproveWithLocationButton,
  suggestions,
  toggleLocation,
  urlWillCrashOffline,
  usingOfflineSuggestions,
}: Props ) => {
  const { t } = useTranslation( );
  const {
    otherSuggestions,
    topSuggestion,
  } = suggestions;

  const taxonIds = otherSuggestions?.map( s => s.taxon.id );
  const observers = useObservers( taxonIds );
  const isEmptyList = !topSuggestion && otherSuggestions?.length === 0;
  const showOfflineText = !isLoading && usingOfflineSuggestions && !isEmptyList;

  // Only "other" suggestions reach this, and they are never null; the top
  // section, whose data can hold null, has its own renderItem
  const renderSuggestion = useCallback<SectionListRenderItem<UseSuggestionsSuggestion | null>>( (
    { item: suggestion },
  ) => suggestion && (
    <Suggestion
      accessibilityHint={t( "Chooses-taxon" )}
      suggestion={suggestion}
      onTaxonChosen={onTaxonChosen}
    />
  ), [onTaxonChosen, t] );

  const renderEmptyList = useMemo( ( ) => (
    <SuggestionsEmpty
      hasTopSuggestion={!!topSuggestion}
      isLoading={isLoading}
      onTaxonChosen={onTaxonChosen}
      reloadSuggestions={reloadSuggestions}
      urlWillCrashOffline={urlWillCrashOffline}
    />
  ), [isLoading, topSuggestion, onTaxonChosen, urlWillCrashOffline, reloadSuggestions] );

  const renderFooter = useMemo( ( ) => (
    <SuggestionsFooter
      debugData={debugData}
      handleSkip={handleSkip}
      hideLocationToggleButton={hideLocationToggleButton}
      hideSkip={hideSkip}
      shouldUseEvidenceLocation={shouldUseEvidenceLocation}
      observers={observers}
      onCropPhoto={onCropPhoto}
      toggleLocation={toggleLocation}
    />
  ), [
    debugData,
    handleSkip,
    hideLocationToggleButton,
    hideSkip,
    shouldUseEvidenceLocation,
    observers,
    onCropPhoto,
    toggleLocation,
  ] );

  const renderHeader = useMemo( ( ) => (
    <SuggestionsHeader
      onPressPhoto={onPressPhoto}
      photoUris={photoUris}
      reloadSuggestions={reloadSuggestions}
      selectedPhotoUri={selectedPhotoUri}
      showOfflineText={showOfflineText}
      improveWithLocationButtonOnPress={improveWithLocationButtonOnPress}
      showImproveWithLocationButton={showImproveWithLocationButton}
    />
  ), [
    onPressPhoto,
    photoUris,
    reloadSuggestions,
    selectedPhotoUri,
    improveWithLocationButtonOnPress,
    showImproveWithLocationButton,
    showOfflineText,
  ] );

  const renderSectionHeader = (
    { section }: { section: SectionListData<UseSuggestionsSuggestion | null, { title: string }> },
  ) => {
    if ( section?.data.length === 0 || isLoading ) {
      return null;
    }
    return (
      <Heading4 className="mt-6 mb-4 ml-4 bg-white">{section?.title}</Heading4>
    );
  };

  const renderTopSuggestion = ( { item }: { item: UseSuggestionsSuggestion | null } ) => {
    if ( isLoading ) { return null; }
    if ( !item ) {
      return (
        <Body1 className="mx-2 p-4 text-center text-xl">
          {t( "We-are-not-confident-enough-to-make-a-top-ID-suggestion" )}
        </Body1>
      );
    }
    return (
      <View className="bg-inatGreen/[.13]">
        <Suggestion
          accessibilityHint={t( "Chooses-top-taxon" )}
          suggestion={item}
          onTaxonChosen={onTaxonChosen}
        />
      </View>
    );
  };

  const createSections = ( ) => {
    if ( isLoading ) {
      return [];
    }
    if ( isEmptyList ) {
      return [];
    }
    return [{
      title: t( "TOP-ID-SUGGESTION" ),
      // If there is a top suggestion we want to show it, but if there isn't
      // we will still show the section with a notice saying there's nothing
      // to show, so data can't be empty
      data: [topSuggestion || null],
      renderItem: renderTopSuggestion,
    }, {
      title: t( "OTHER-SUGGESTIONS" ),
      data: otherSuggestions,
    }];
  };

  const sections = createSections( );

  return (
    <ScreenShell testID="suggestions">
      <SectionList
        ListEmptyComponent={renderEmptyList}
        ListFooterComponent={renderFooter}
        ListHeaderComponent={renderHeader}
        renderItem={renderSuggestion}
        renderSectionHeader={renderSectionHeader}
        sections={sections}
        stickySectionHeadersEnabled={false}
        testID="Suggestions.SectionList"
      />
    </ScreenShell>
  );
};

export default Suggestions;
