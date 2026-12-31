import { SPECIES_COUNTS_VERBOSE_SUMMARY_FIELDS } from "api/fields";
import type { SpeciesCountsParams } from "api/observations";
import { fetchSpeciesCounts } from "api/observations";
import type { ApiSpeciesCountVerboseSummary } from "api/types";
import { RealmContext } from "providers/contexts";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { UpdateMode } from "realm";
import Taxon from "realmModels/Taxon";
import { useOnboardingShown } from "sharedHelpers/installData";
import { log } from "sharedHelpers/logger";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import { useAuthenticatedQuery } from "sharedHooks";
import { zustandStorage } from "stores/useStore";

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

// The most the API returns per page
const TAXA_PER_PAGE = 500;
const MAX_PAGES = 10;
const RADIUS_KM = 100;
// About half the radius
const MAX_DEGREES_MOVED = 0.5;
const LAST_PRELOAD_KEY = "lastCommonNamesPreload";

interface Preload {
  location: { latitude: number; longitude: number } | null;
  finishedAt: number;
}

const savePreload = ( location: UserLocation | null ) => {
  const preload: Preload = {
    location: location && { latitude: location.latitude, longitude: location.longitude },
    finishedAt: Date.now( ),
  };
  zustandStorage.setItem( LAST_PRELOAD_KEY, JSON.stringify( preload ) );
};

const hasRecentPreload = ( location: UserLocation | null ) => {
  const saved = zustandStorage.getItem( LAST_PRELOAD_KEY );
  if ( typeof saved !== "string" ) return false;
  const last: Preload = JSON.parse( saved );
  if ( Date.now( ) - last.finishedAt > ONE_WEEK_MS ) return false;
  // Names from anywhere will do if we don't know where we are
  if ( !location ) return true;
  return !!last.location
    && Math.abs( last.location.latitude - location.latitude ) < MAX_DEGREES_MOVED
    && Math.abs( last.location.longitude - location.longitude ) < MAX_DEGREES_MOVED;
};

const useTaxonCommonNames = ( ) => {
  const [onboardingShown] = useOnboardingShown( );
  // undefined until we've looked for a location, null if there isn't one
  const [userLocation, setUserLocation] = useState<UserLocation | null | undefined>( );
  const hasLocation = !!userLocation;
  // Start over from the first page when the location changes
  const [progress, setProgress] = useState( { userLocation, page: 1 } );
  const page = progress.userLocation === userLocation
    ? progress.page
    : 1;

  const params: SpeciesCountsParams = {
    per_page: TAXA_PER_PAGE,
    page,
    fields: SPECIES_COUNTS_VERBOSE_SUMMARY_FIELDS,
    // Without a location, this requests the most observed taxa worldwide
    ...( userLocation && {
      lat: userLocation.latitude,
      lng: userLocation.longitude,
      radius: RADIUS_KM,
    } ),
  };

  const realm = useRealm( );
  const { data } = useAuthenticatedQuery(
    ["fetchSpeciesCounts", userLocation, page],
    optsWithAuth => fetchSpeciesCounts<ApiSpeciesCountVerboseSummary>(
      params,
      optsWithAuth,
    ),
    {
      enabled: userLocation !== undefined && !hasRecentPreload( userLocation ),
      // Don't fetch a page again when the app is foregrounded or reconnects
      staleTime: Infinity,
    },
  );

  useEffect( ( ) => {
    const fetchLocation = async ( ) => {
      if ( !onboardingShown || hasLocation ) return;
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
  }, [hasLocation, onboardingShown] );

  useEffect( ( ) => {
    if ( userLocation === undefined || !data || !( "results" in data ) || !data.results ) return;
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
        ? (
          localTaxon._synced_at
          && ( Date.now( ) - Number( localTaxon._synced_at ) > ONE_WEEK_MS )
        )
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

    safeRealmWrite( realm, ( ) => {
      taxaToSave.forEach( taxon => {
        // One taxon we can't save shouldn't keep the rest from being saved
        try {
          const mappedTaxon = Taxon.mapApiToRealm( taxon, realm );
          realm.create( "Taxon", Taxon.forUpdate( mappedTaxon ), UpdateMode.Modified );
        } catch ( saveError ) {
          logger.error( `Failed to save taxon ${taxon.id}`, saveError );
        }
      } );
    }, "saving taxa in useTaxonCommonNames" );

    if ( data.results.length === TAXA_PER_PAGE && page < MAX_PAGES ) {
      setProgress( { userLocation, page: page + 1 } );
    } else {
      savePreload( userLocation );
    }
  }, [data, page, realm, userLocation] );

  return null;
};

export default useTaxonCommonNames;
