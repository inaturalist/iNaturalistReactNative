import {
  useNetInfo,
} from "@react-native-community/netinfo";
import { useQueryClient } from "@tanstack/react-query";
import scoreImage from "api/computerVision";
import i18n from "i18next";
import { RealmContext } from "providers/contexts";
import {
  useCallback, useEffect, useState,
} from "react";
import { UpdateMode } from "realm";
import Taxon from "realmModels/Taxon";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import {
  useAuthenticatedQuery,
  useCurrentUser,
} from "sharedHooks";
import useStore from "stores/useStore";

import type {
  OnlineSuggestionsApiResponse,
  OnlineSuggestionsQueryResponse,
} from "./onlineSuggestions";
import {
  INITIAL_SCORE_IMAGE_TIMEOUT,
  RETRY_SCORE_IMAGE_TIMEOUT,
  shimApiResponseForCommonAncestor,
} from "./onlineSuggestions";
import { predictOffline } from "./predictOffline";
import { startOfflineExperimentInBackground } from "./suggestionComparisonExperiment";
import type { ScoreImageParams, UseSuggestionsOnlineSuggestion } from "./types";

const { useRealm } = RealmContext;

interface OnlineSuggestionOptions {
  onFetchError: ( options: { isOnline: boolean } ) => void;
  onFetched: ( options: { isOnline: boolean } ) => void;
  scoreImageParams?: ScoreImageParams;
  queryKey: string[];
  shouldFetchOnlineSuggestions: boolean;
}

interface UseOnlineSuggestionsResponse {
  dataUpdatedAt: number;
  onlineSuggestions?: {
    results: UseSuggestionsOnlineSuggestion[];
    common_ancestor?: UseSuggestionsOnlineSuggestion;
  };
  timedOut: boolean;
  error: Error | null;
  resetTimeout: ( options?: { isRetry?: boolean } ) => void;
  refetch: () => void;
}

const useOnlineSuggestions = (
  options: OnlineSuggestionOptions,
): UseOnlineSuggestionsResponse => {
  const realm = useRealm( );
  const {
    onFetchError,
    onFetched,
    scoreImageParams,
    queryKey,
    shouldFetchOnlineSuggestions,
  } = options;

  const queryClient = useQueryClient( );
  const [timedOut, setTimedOut] = useState( false );
  const [timeoutMs, setTimeoutMs] = useState( INITIAL_SCORE_IMAGE_TIMEOUT );
  const { isConnected } = useNetInfo( );
  const currentUser = useCurrentUser();
  // Use locale in case there is no user session
  const locale = i18n?.language ?? "en";

  const getCurrentObservation = useStore( state => state.getCurrentObservation );

  // TODO if this is a remote observation with an `id` param, use
  // scoreObservation instead so we don't have to spend time resizing and
  // uploading images
  const {
    data: onlineSuggestions,
    dataUpdatedAt,
    refetch,
    fetchStatus,
    error,
  } = useAuthenticatedQuery<OnlineSuggestionsQueryResponse>(
    queryKey,
    async optsWithAuth => {
      const obsUuid = getCurrentObservation().uuid;
      const params = {
        ...scoreImageParams,
        ...( !currentUser && { locale } ),
      };

      const suggestionsResponse
        = await scoreImage( params, optsWithAuth ) as OnlineSuggestionsApiResponse;

      // there's a slight discrepancy between online/offline responses which this smooths over for
      // the eventual UI
      const shimmedOnlineResponse = shimApiResponseForCommonAncestor( suggestionsResponse );

      if ( !!scoreImageParams && typeof obsUuid === "string" ) {
        startOfflineExperimentInBackground(
          obsUuid,
          shimmedOnlineResponse,
          () => predictOffline( {
            latitude: scoreImageParams.lat,
            longitude: scoreImageParams.lng,
            photoUri: scoreImageParams.image.uri,
            realm,
          } ),
        );
      }

      return shimmedOnlineResponse;
    },
    {
      enabled: !!shouldFetchOnlineSuggestions
        && !!scoreImageParams,
      allowAnonymousJWT: true,
    },
  );

  // Give up on suggestions request after a timeout
  useEffect( ( ) => {
    const timer = setTimeout( ( ) => {
      if ( onlineSuggestions === undefined ) {
        queryClient.cancelQueries( { queryKey } );
        onFetchError( { isOnline: true } );
        setTimedOut( true );
      }
    }, timeoutMs );

    return ( ) => {
      clearTimeout( timer );
    };
  }, [onlineSuggestions, queryKey, queryClient, onFetchError, timeoutMs] );

  const resetTimeout = useCallback( ( { isRetry = false }: { isRetry?: boolean } = {} ) => {
    setTimedOut( false );
    setTimeoutMs( isRetry
      ? RETRY_SCORE_IMAGE_TIMEOUT
      : INITIAL_SCORE_IMAGE_TIMEOUT );
  }, [] );

  useEffect( () => {
    if ( isConnected === false ) {
      setTimedOut( true );
    }
  }, [isConnected] );

  useEffect( ( ) => {
    if ( onlineSuggestions !== undefined ) {
      // we're already getting all this taxon information anytime we make this API
      // call, so we might as well store it in realm immediately instead of waiting
      // for useTaxon to fetch individual taxon results
      const mappedTaxa = onlineSuggestions.results.map(
        suggestion => Taxon.mapApiToRealm( suggestion.taxon, realm ),
      );
      if ( onlineSuggestions?.common_ancestor ) {
        const mappedCommonAncestor = Taxon
          .mapApiToRealm( onlineSuggestions?.common_ancestor.taxon, realm );
        mappedTaxa.push( mappedCommonAncestor );
      }
      safeRealmWrite( realm, ( ) => {
        mappedTaxa.forEach( remoteTaxon => {
          realm.create(
            "Taxon",
            Taxon.forUpdate( remoteTaxon ),
            UpdateMode.Modified,
          );
        } );
      }, "saving remote taxon from onlineSuggestions" );
      onFetched( { isOnline: true } );
    } else if ( error ) {
      onFetchError( { isOnline: true } );
    }
  }, [onFetchError, onlineSuggestions, error, onFetched, realm] );

  const queryObject = {
    dataUpdatedAt,
    error,
    refetch,
    timedOut,
    resetTimeout,
    fetchStatus,
  };

  return timedOut
    ? {
      ...queryObject,
      onlineSuggestions: undefined,
    }
    : {
      ...queryObject,
      onlineSuggestions,
    };
};

export default useOnlineSuggestions;
