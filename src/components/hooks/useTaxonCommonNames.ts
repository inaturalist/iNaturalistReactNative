import { SPECIES_COUNTS_VERBOSE_SUMMARY_FIELDS } from "api/fields";
import type { SpeciesCountsParams } from "api/observations";
import { fetchSpeciesCounts } from "api/observations";
import type { ApiSpeciesCountVerboseSummary } from "api/types";
import { RealmContext } from "providers/contexts";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { UpdateMode } from "realm";
import Taxon from "realmModels/Taxon";
import { log } from "sharedHelpers/logger";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import { useAuthenticatedQuery } from "sharedHooks";
import useTranslation from "sharedHooks/useTranslation";

import type { UserLocation } from "../../sharedHelpers/fetchCoarseUserLocation";
import fetchCoarseUserLocation from "../../sharedHelpers/fetchCoarseUserLocation";

const logger = log.extend( "useTaxonCommonNames" );

const { useRealm } = RealmContext;

// Some of the following code might be repetitive with useTaxon
// since we're storing taxon data to realm in each case
const ONE_WEEK_MS = (
  1000 // ms / s
  * 60 // s / min
  * 60 // min / hr
  * 24 // hr / day
  * 7 // day / wk
);

const useTaxonCommonNames = ( ) => {
  // undefined until we've looked for a location, null if there isn't one
  const [userLocation, setUserLocation] = useState<UserLocation | null | undefined>( );
  const hasLocation = !!userLocation;
  const { i18n } = useTranslation( );
  const locale = i18n.language;
  const previousLocale = useRef( locale );

  const params: SpeciesCountsParams = {
    per_page: 500,
    fields: SPECIES_COUNTS_VERBOSE_SUMMARY_FIELDS,
    locale,
    // Without a location, this requests the most observed taxa worldwide
    ...( userLocation && {
      lat: userLocation.latitude,
      lng: userLocation.longitude,
    } ),
  };

  const realm = useRealm( );
  const { data } = useAuthenticatedQuery(
    ["fetchSpeciesCounts", userLocation, locale],
    optsWithAuth => fetchSpeciesCounts<ApiSpeciesCountVerboseSummary>(
      params,
      optsWithAuth,
    ),
    {
      enabled: userLocation !== undefined,
    },
  );

  useEffect( ( ) => {
    const fetchLocation = async ( ) => {
      if ( hasLocation ) return;
      const location = await fetchCoarseUserLocation( );
      // Lookups can overlap, so keep the first location found
      setUserLocation( current => current || location );
    };
    fetchLocation( );
    const subscription = AppState.addEventListener( "change", nextAppState => {
      if ( nextAppState === "active" ) {
        fetchLocation( );
      }
    } );
    return ( ) => subscription.remove( );
  }, [hasLocation] );

  useEffect( ( ) => {
    if ( previousLocale.current === locale ) return;
    // i18next may not have set its language by the first render
    const isFirstLocale = !previousLocale.current;
    previousLocale.current = locale;
    if ( isFirstLocale ) return;
    safeRealmWrite( realm, ( ) => {
      realm.objects( "Taxon" ).update( "_synced_at", new Date( 0 ) );
    }, "expiring taxa after language change in useTaxonCommonNames" );
  }, [locale, realm] );

  useEffect( ( ) => {
    if ( !data || !( "results" in data ) || !data.results ) return;
    const taxaToSave = data.results.flatMap( ( { taxon } ) => {
      if ( !taxon ) return [];
      const localTaxon = realm.objectForPrimaryKey( "Taxon", taxon.id );
      const missingAttributes = localTaxon
        ? (
          !localTaxon.preferred_common_name
          || !localTaxon.name
          || !localTaxon.rank_level
        )
        : false;
      const outOfDate = localTaxon
        ? ( localTaxon._synced_at && ( Date.now( ) - localTaxon._synced_at > ONE_WEEK_MS ) )
        : false;
      const localTaxonNeedsSync = (
        // Definitely sync if there's no local copy
        !localTaxon
          // Sync if the local copy hasn't been synced in a week
          || outOfDate
          // Sync if missing a common name, name or rank
          || missingAttributes
      );
      return localTaxonNeedsSync
        ? [taxon]
        : [];
    } );
    if ( taxaToSave.length === 0 ) return;

    safeRealmWrite( realm, ( ) => {
      taxaToSave.forEach( taxon => {
        // One taxon we can't save shouldn't keep the rest from being saved
        try {
          const mappedTaxon = {
            ...Taxon.mapApiToRealm( taxon, realm ),
            preferred_common_name: taxon.preferred_common_name ?? null,
          };
          realm.create( "Taxon", Taxon.forUpdate( mappedTaxon ), UpdateMode.Modified );
        } catch ( saveError ) {
          logger.error( `Failed to save taxon ${taxon.id}`, saveError );
        }
      } );
    }, "saving taxa in useTaxonCommonNames" );
  }, [data, realm] );

  return null;
};

export default useTaxonCommonNames;
