import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import {
  ActivityIndicator,
  Body2,
  Divider,
  Heading3,
  INatIcon,
} from "components/SharedComponents";
import { Pressable, View } from "components/styledComponents";
import type { PropsWithChildren } from "react";
import React from "react";
import { formatObservationDate } from "sharedHelpers/dateAndTime";
import { useTranslation } from "sharedHooks";
import colors from "styles/tailwindColors";

import { always } from "./visibility";
import WildStatusToggle from "./WildStatusToggle";

type Status = "passed" | "missing" | "pending";

const StatusIndicator = ( { status }: { status: Status } ) => {
  if ( status === "passed" ) {
    return <INatIcon name="checkmark-circle" size={19} color={colors.inatGreen} />;
  }
  if ( status === "missing" ) {
    return <INatIcon name="triangle-exclamation" size={19} color={colors.warningRed} />;
  }
  return null;
};

interface RowProps {
  icon: React.ReactNode;
  label: string;
  status: Status;
  testID: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  onPress?: ( ) => void;
}

const Row = ( {
  icon, label, status, testID, accessibilityLabel, accessibilityHint, onPress,
}: RowProps ) => {
  const content = (
    <>
      <View className="flex-1 flex-row items-center gap-[10px]">
        {icon}
        <Body2 className={`flex-1 ${status === "missing"
          ? "text-warningRed"
          : ""}`}
        >
          {label}
        </Body2>
      </View>
      <StatusIndicator status={status} />
    </>
  );
  if ( !onPress ) {
    return (
      <View
        testID={testID}
        className="flex-row items-center gap-[10px]"
        accessible
        accessibilityLabel={accessibilityLabel || label}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      className="flex-row items-center gap-[10px]"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
    >
      {content}
    </Pressable>
  );
};

const RowIcon = ( { children }: PropsWithChildren ) => (
  <View className="w-[15px] h-[18px] items-center justify-center">
    {children}
  </View>
);

const iconColor = ( status: Status ) => ( status === "missing"
  ? colors.warningRed
  : colors.darkGray );

const YourObservation = ( ) => {
  const { t, i18n } = useTranslation( );
  const { state, observation, actions } = useMatchV2( );
  const { missing, isFetchingLocation } = state;
  const { location } = observation;

  const photoStatus: Status = missing.photoOrSound
    ? "missing"
    : "passed";

  let locationStatus: Status = "passed";
  let locationLabel = t( "Add-Location" );
  if ( location ) {
    locationLabel = t( "Location-location", {
      location: location.placeGuess || t( "Lat-Lon", {
        latitude: location.latitude,
        longitude: location.longitude,
      } ),
    } );
  } else if ( isFetchingLocation ) {
    locationStatus = "pending";
    locationLabel = t( "Fetching-location" );
  } else {
    locationStatus = "missing";
  }

  const dateStatus: Status = missing.date
    ? "missing"
    : "passed";
  const dateLabel = missing.date
    ? t( "Add-Date" )
    : t( "Date-date", { date: formatObservationDate( observation.observedOn, i18n ) } );

  return (
    <View
      testID="MatchV2.module.yourObservation"
      className={`pt-[15px] pb-5 px-[15px] gap-[10px] ${state.hasMissingData
        ? "bg-warningRed/10"
        : "bg-lightGreen"}`}
    >
      <Heading3>{t( "Your-observation" )}</Heading3>
      <View className="p-[15px] gap-[13px] rounded-[10px] bg-white border border-lightGray">
        <Row
          testID="MatchV2.yourObservation.media"
          icon={(
            <RowIcon>
              <INatIcon name="photo-library" size={15} color={iconColor( photoStatus )} />
            </RowIcon>
          )}
          label={t( "Photo-or-sound" )}
          accessibilityLabel={photoStatus === "missing"
            ? t( "Photo-or-sound-missing" )
            : t( "Photo-or-sound-added" )}
          status={photoStatus}
        />
        <Divider />
        <Row
          testID="MatchV2.addLocation"
          icon={(
            <RowIcon>
              {isFetchingLocation && (
                <ActivityIndicator
                  testID="MatchV2.yourObservation.fetchingLocation"
                  className="absolute"
                  size={25}
                />
              )}
              <INatIcon
                name="map-marker-outline"
                size={15}
                color={iconColor( locationStatus )}
              />
            </RowIcon>
          )}
          label={locationLabel}
          accessibilityHint={location
            ? t( "Changes-this-observations-location" )
            : t( "Adds-a-location-to-this-observation" )}
          status={locationStatus}
          onPress={location
            ? actions.openLocationPicker
            : actions.addLocation}
        />
        <Divider />
        <Row
          testID="MatchV2.yourObservation.date"
          icon={(
            <RowIcon>
              <INatIcon name="clock-outline" size={15} color={iconColor( dateStatus )} />
            </RowIcon>
          )}
          label={dateLabel}
          accessibilityHint={missing.date
            ? t( "Adds-a-date-to-this-observation" )
            : t( "Changes-this-observations-date" )}
          status={dateStatus}
          onPress={actions.openDatePicker}
        />
        <Divider />
        <View className="flex-row items-center gap-[10px]">
          <View className="flex-1 flex-row items-center gap-[10px]">
            <RowIcon>
              <INatIcon name="pot-outline" size={14} color={colors.darkGray} />
            </RowIcon>
            <Body2 className="flex-1">{t( "Wild-status--match" )}</Body2>
          </View>
          <WildStatusToggle captive={observation.captive} onChange={actions.setCaptive} />
        </View>
      </View>
    </View>
  );
};

const yourObservationModule: MatchV2Module = {
  key: "yourObservation",
  isVisible: always,
  Component: YourObservation,
};

export default yourObservationModule;
