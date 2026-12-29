import { useNavigation } from "@react-navigation/native";
import classnames from "classnames";
import {
  Button,
  Heading4,
  IconicTaxonChooser,
  INatIcon,
  TaxonResult,
} from "components/SharedComponents";
import { View } from "components/styledComponents";
import capitalize from "lodash/capitalize";
import type { NoBottomTabStackScreenProps, TabStackScreenProps } from "navigation/types";
import { RealmContext } from "providers/contexts";
import React, { useCallback, useEffect } from "react";
import type { RealmTaxon } from "realmModels/types";
import { useTranslation } from "sharedHooks";
import colors from "styles/tailwindColors";

const { useRealm } = RealmContext;

interface Props {
  currentObservation: {
    taxon?: {
      name: string;
      rank_level: number;
    };
    observationPhotos: object[];
  };
  resetScreen: boolean;
  setResetScreen: ( resetScreen: boolean ) => void;
  updateObservationKeys: ( param: { taxon: RealmTaxon | undefined } ) => void;
}

const IdentificationSection = ( {
  currentObservation,
  resetScreen,
  setResetScreen,
  updateObservationKeys,
}: Props ) => {
  const { t } = useTranslation( );
  const navigation = useNavigation<
    NoBottomTabStackScreenProps<"ObsEdit">["navigation"] &
    TabStackScreenProps<"ObsEdit">["navigation"]
  >( );
  const realm = useRealm( );

  const identTaxon = currentObservation?.taxon;
  const hasPhotos = currentObservation?.observationPhotos?.length > 0;

  const hasIdentification = identTaxon && identTaxon.rank_level !== 100;

  const removeTaxon = useCallback( ( ) => {
    updateObservationKeys( { taxon: undefined } );
  }, [updateObservationKeys] );

  const navToSuggestions = useCallback( ( ) => {
    if ( hasPhotos ) {
      navigation.push( "Suggestions", {
        entryScreen: "ObsEdit",
        lastScreen: "ObsEdit",
        hideSkip: hasIdentification,
      } );
    } else {
      // Go directly to taxon search in case there are no photos
      navigation.navigate( "SuggestionsTaxonSearch", {
        entryScreen: "ObsEdit",
        lastScreen: "ObsEdit",
      } );
    }
  }, [
    hasIdentification,
    hasPhotos,
    navigation,
  ] );

  const navToSuggestionsSearch = useCallback( ( ) => {
    navigation.navigate( "SuggestionsTaxonSearch", {
      entryScreen: "ObsEdit",
      lastScreen: "ObsEdit",
    } );
  }, [navigation] );

  useEffect( ( ) => {
    // by adding resetScreen as a key in renderIconicTaxonChooser,
    // we force React to rerender and reset the horizontal scroll position
    // when a user navigates between multiple observations
    if ( resetScreen ) {
      setResetScreen( false );
    }
  }, [resetScreen, setResetScreen] );

  const renderIconicTaxonChooser = ( ) => (
    <View key={resetScreen?.toString( )}>
      <IconicTaxonChooser
        before={(
          <View className="flex-row ml-6">
            {hasPhotos
              ? (
                <Button
                  level={identTaxon
                    ? "neutral"
                    : "focus"}
                  onPress={navToSuggestions}
                  text={t( "IDENTIFY" )}
                  className={classnames( "rounded-full py-1 mr-4 h-[36px]", {
                    "border border-darkGray border-[2px]": identTaxon,
                  } )}
                  testID="ObsEdit.IDWithAI"
                  icon={(
                    // compact pill keeps its 8px icon gap; Button uses 14px
                    <View className="-mr-[6px]">
                      <INatIcon
                        name="sparkly-label"
                        size={24}
                        color={identTaxon
                          ? colors.darkGray
                          : colors.white}
                      />
                    </View>
                  )}
                  accessibilityLabel={t( "View-suggestions" )}
                />
              )
              : null}
            <Button
              level="neutral"
              onPress={navToSuggestionsSearch}
              text={t( "SEARCH" )}
              className="rounded-full py-1 h-[36px] border border-darkGray border-[2px]"
              testID="ObsEdit.Suggestions"
              icon={(
                <View className="-mr-[6px]">
                  <INatIcon
                    name="magnifying-glass"
                    size={18}
                    color={colors.darkGray}
                  />
                </View>
              )}
              accessibilityLabel={t( "View-suggestions" )}
            />
          </View>
        )}
        chosen={
          identTaxon
            ? [identTaxon.name.toLowerCase()]
            : []
        }
        onTaxonChosen={taxonName => {
          const capitalizedTaxonName = capitalize( taxonName );
          if (
            // user chose unknown
            taxonName === "unknown"
            // user tapped the selected iconic taxon to unselect
            || identTaxon?.name === capitalizedTaxonName
          ) {
            updateObservationKeys( { taxon: undefined } );
          } else {
            const newTaxon = realm?.objects( "Taxon" )
              .filtered( "name = $0", capitalizedTaxonName )[0];
            updateObservationKeys( { taxon: newTaxon } );
          }
        }}
        withoutUnknown
      />
    </View>
  );

  return (
    <View className="mt-2">
      <View className="ml-6 flex-row">
        <Heading4>{t( "IDENTIFICATION" )}</Heading4>
        {hasIdentification && (
          <View className="ml-3">
            <INatIcon name="checkmark-circle" size={19} color={colors.inatGreen} />
          </View>
        )}
      </View>
      {identTaxon && (
        <View className="mt-5 mx-6">
          <TaxonResult
            accessibilityHint={t( "Edits-this-observations-taxon" )}
            asListItem={false}
            fetchRemote={false}
            handleTaxonOrEditPress={navToSuggestions}
            handleRemovePress={removeTaxon}
            hideInfoButton
            hideNavButtons
            showEditButton
            showRemoveButton
            taxon={identTaxon}
          />
        </View>
      )}
      <View className="mt-5">
        {renderIconicTaxonChooser( )}
      </View>
    </View>
  );
};

export default IdentificationSection;
