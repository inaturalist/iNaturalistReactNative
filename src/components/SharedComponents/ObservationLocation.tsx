import classNames from "classnames";
import checkCamelAndSnakeCase from "components/ObsDetails/helpers/checkCamelAndSnakeCase";
import { Body4 } from "components/SharedComponents";
import ContentWithIcon from "components/SharedComponents/ObsDetails/ContentWithIcon";
import { View } from "components/styledComponents";
import React, { useMemo } from "react";
import type { Geoprivacy } from "realmModels/geoprivacy";
import {
  GEOPRIVACY_OBSCURED,
  GEOPRIVACY_PRIVATE,
} from "realmModels/geoprivacy";
import { useTranslation } from "sharedHooks";

export interface ObservationLocationObservation {
  geoprivacy?: Geoprivacy;
  taxon_geoprivacy?: Geoprivacy;
  // checkCamelAndSnakeCase looks up both casings
  placeGuess?: string | null;
  place_guess?: string | null;
  privatePlaceGuess?: string | null;
  private_place_guess?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  privateLatitude?: number | null;
  privateLongitude?: number | null;
  positional_accuracy?: number | null;
}

interface Props {
  classNameMargin?: string;
  details?: boolean; // Same as withCoordinates && withGeoprivacy
  observation: ObservationLocationObservation;
  withCoordinates?: boolean;
  withGeoprivacy?: boolean;
}

const ObservationLocation = ( {
  classNameMargin,
  details,
  observation,
  withCoordinates,
  withGeoprivacy,
}: Props ) => {
  const { t } = useTranslation( );
  const geoprivacy = observation?.geoprivacy;
  const taxonGeoprivacy = observation?.taxon_geoprivacy;

  let displayLocation = useMemo(
    ( ) => checkCamelAndSnakeCase(
      observation,
      observation.private_place_guess
        ? "privatePlaceGuess"
        : "placeGuess",
    ),
    [observation],
  );

  let displayGeoprivacy = t( "Open" );
  if ( geoprivacy === GEOPRIVACY_OBSCURED ) {
    displayGeoprivacy = t( "Obscured" );
  }
  if ( geoprivacy === GEOPRIVACY_PRIVATE ) {
    displayGeoprivacy = t( "Private" );
  }

  const displayCoords = useMemo( ( ) => {
    if (
      typeof ( observation?.latitude ) !== "number"
      && typeof ( observation.privateLatitude ) !== "number"
    ) return null;
    const accuracy = observation?.positional_accuracy?.toFixed( 0 ) || t( "none--accuracy" );
    if ( typeof ( observation.privateLatitude ) === "number" ) {
      return t( "Lat-Lon-Acc", {
        latitude: observation.privateLatitude,
        longitude: observation.privateLongitude,
        accuracy,
      } );
    }
    return t( "Lat-Lon-Acc", {
      latitude: observation.latitude,
      longitude: observation.longitude,
      accuracy,
    } );
  }, [observation, t] );

  if ( !displayLocation ) {
    if ( displayCoords && !details ) {
      displayLocation = displayCoords;
    } else {
      displayLocation = t( "No-Location" );
    }
  }

  const inner = useMemo( ( ) => (
    <View className="flex-1 flex-col gap-y-[11px]">
      <Body4
        className="text-darkGray"
        ellipsizeMode="tail"
      >
        {displayLocation}
      </Body4>
      {( ( details || withCoordinates ) && displayCoords )
       && (
         <Body4
           className="text-darkGray"
           numberOfLines={1}
           ellipsizeMode="tail"
         >
           {displayCoords}
         </Body4>
       )}
    </View>
  ), [
    details,
    displayCoords,
    displayLocation,
    withCoordinates,
  ] );

  const locationIcon = () => {
    if ( geoprivacy === GEOPRIVACY_PRIVATE || taxonGeoprivacy === GEOPRIVACY_PRIVATE ) {
      return "private";
    }
    if ( geoprivacy === GEOPRIVACY_OBSCURED || taxonGeoprivacy === GEOPRIVACY_OBSCURED ) {
      return "obscured";
    }
    return "location";
  };

  if ( !observation ) {
    return null;
  }

  return (
    <View
      className={classNames( "flex flex-col", classNameMargin )}
      accessible
      accessibilityLabel={t( "Location" )}
      accessibilityValue={{
        text: displayLocation,
      }}
    >
      <ContentWithIcon icon={locationIcon()} size={13}>{ inner }</ContentWithIcon>
      {( details || withGeoprivacy ) && (
        <ContentWithIcon icon="globe-outline" size={14} classNameMargin="mt-[11px]">
          <View className="flex-row gap-x-[2px]">
            <Body4
              className="text-darkGray"
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {t( "Geoprivacy-status", { status: displayGeoprivacy } )}
            </Body4>
          </View>
        </ContentWithIcon>
      )}
    </View>
  );
};

export default ObservationLocation;
