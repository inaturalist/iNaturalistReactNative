import { useNavigation, useRoute } from "@react-navigation/native";
import {
  Body1,
  Body4,
  DateDisplay,
  DisplayTaxon,
  InlineUser,
  ObservationLocation,
  ObsStatus,
} from "components/SharedComponents";
import type {
  ObservationLocationObservation,
} from "components/SharedComponents/ObservationLocation";
import type { ObsStatusObservation } from "components/SharedComponents/ObsStatus";
import { View } from "components/styledComponents";
import React from "react";
import {
  useTranslation,
} from "sharedHooks";

interface Props {
  belongsToCurrentUser: boolean;
  isConnected: boolean;
  // ObservationLocationObservation covers geoprivacy and taxon_geoprivacy (also read here)
  observation: ObsStatusObservation & ObservationLocationObservation & {
    // ObsDetailsOverview reads id; DisplayTaxon takes any object
    taxon?: { id?: number } | null;
    // ObsDetailsOverview, InlineUser
    user?: {
      id: number;
      icon_url?: string | null;
      login?: string | null;
      prefers_community_taxa?: boolean | null;
    } | null;
    prefersCommunityTaxon?: boolean | null;
    // DateDisplay
    time_observed_at?: string | null;
    observed_on_string?: string | null;
    observed_on?: string | null;
    observed_time_zone?: string | null;
  };
}

const ObsDetailsOverview = ( {
  belongsToCurrentUser,
  isConnected,
  observation,
}: Props ) => {
  const navigation = useNavigation( );
  const route = useRoute( );
  const { t } = useTranslation( );
  const geoprivacy = observation?.geoprivacy;
  const taxonGeoprivacy = observation?.taxon_geoprivacy;

  const communityTaxon = observation?.taxon;

  const showCommunityTaxon = ( ) => {
    if ( !communityTaxon ) {
      return (
        <View className="justify-center ml-1">
          <Body1>{t( "Unknown--taxon" )}</Body1>
        </View>
      );
    }
    return (
      <DisplayTaxon
        taxon={communityTaxon}
        // TS error: keyed navigate() calls don't match the navigator's param types (as in
        // CommunityTaxon). Fix in one pass over all keyed navigate() calls, not file by file.
        handlePress={( ) => (
          navigation.navigate( {
            // Ensure button mashing doesn't open multiple TaxonDetails instances
            key: `${route.key}-ObsDetailsOverview-TaxonDetails-${communityTaxon.id}`,
            name: "TaxonDetails",
            params: { id: communityTaxon.id },
          } )
        )}
        testID={`ObsDetails.taxon.${communityTaxon.id}`}
        accessibilityHint={t( "Navigates-to-taxon-details" )}
      />
    );
  };

  return (
    <View className="bg-white">
      <View className="flex-row justify-between mx-[15px] mt-[13px]">
        {/*
          TS error: InlineUser's user prop doesn't accept the null or missing user Realm and
          the API can return. Fix when next touching InlineUser; its reads are already guarded.
        */}
        <InlineUser user={observation?.user} isConnected={isConnected} />
        {observation && (
          <DateDisplay
            // TS errors: DateDisplay's props don't accept null or a missing date.
            // Fix when next touching DateDisplay; its date formatters already accept null.
            dateString={
              observation.time_observed_at
              || observation.observed_on_string
              || observation.observed_on
            }
            geoprivacy={geoprivacy}
            taxonGeoprivacy={taxonGeoprivacy}
            belongsToCurrentUser={belongsToCurrentUser}
            maxFontSizeMultiplier={1}
            timeZone={observation.observed_time_zone}
          />
        )}
      </View>
      <View className="flex-row my-[11px] mx-3 items-center">
        <View className="shrink">
          {observation && showCommunityTaxon( )}
        </View>
        <View className="ml-auto">
          <ObsStatus layout="vertical" observation={observation} />
        </View>
      </View>
      {
        (
          observation?.prefersCommunityTaxon === false
          || observation?.user?.prefers_community_taxa === false
        ) && (
          <Body4 className="mx-3 mt-0 mb-2 italic">
            {
              belongsToCurrentUser
                ? t( "You-have-opted-out-of-the-Community-Taxon" )
                : t( "This-observer-has-opted-out-of-the-Community-Taxon" )
            }
          </Body4>
        )
      }
      <ObservationLocation
        observation={observation}
        classNameMargin="mx-3 mb-2"
      />
    </View>
  );
};

export default ObsDetailsOverview;
