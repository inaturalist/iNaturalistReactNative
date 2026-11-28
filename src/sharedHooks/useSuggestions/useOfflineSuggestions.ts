import { RealmContext } from "providers/contexts";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { predictOffline } from "./predictOffline";
import type { UseSuggestionsOfflineSuggestion } from "./types";

const { useRealm } = RealmContext;

const useOfflineSuggestions = (
  photoUri: string,
  options: {
    onFetchError: ( _p: { isOnline: boolean } ) => void;
    onFetched: ( _p: { isOnline: boolean } ) => void;
    latitude?: number;
    longitude?: number;
    tryOfflineSuggestions: boolean;
  },
): {
  offlineSuggestions: {
    results: UseSuggestionsOfflineSuggestion[];
    commonAncestor?: UseSuggestionsOfflineSuggestion;
  };
  refetchOfflineSuggestions: () => void;
} => {
  const realm = useRealm( );
  const [offlineSuggestions, setOfflineSuggestions] = useState<{
    results: UseSuggestionsOfflineSuggestion[];
    commonAncestor?: UseSuggestionsOfflineSuggestion;
  }>( { results: [], commonAncestor: undefined } );
  const [error, setError] = useState( null );

  const {
    onFetchError, onFetched, latitude, longitude, tryOfflineSuggestions,
  } = options;

  const fetchOfflineSuggestions = useCallback( async () => {
    if ( !photoUri ) return;
    try {
      const suggestions = await predictOffline( {
        latitude,
        longitude,
        photoUri,
        realm,
      } );
      if ( !suggestions ) {
        return;
      }
      setOfflineSuggestions( suggestions );
      onFetched( { isOnline: false } );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch ( predictOfflineError: any ) {
      onFetchError( { isOnline: false } );
      setError( predictOfflineError );
    }
  }, [latitude, longitude, onFetchError, onFetched, photoUri, realm] );

  useEffect( ( ) => {
    if ( tryOfflineSuggestions ) {
      fetchOfflineSuggestions();
    }
  }, [fetchOfflineSuggestions, tryOfflineSuggestions] );

  if ( error ) throw error;

  return {
    offlineSuggestions,
    refetchOfflineSuggestions: fetchOfflineSuggestions,
  };
};

export default useOfflineSuggestions;
