import type { PropsWithChildren } from "react";
import React, { createContext, useContext } from "react";

// Failed Match V2 queries register here while mounted, so retry refetches
// only Match's queries and not those of the screens underneath (MOB-2043)
export interface RetryRegistry {
  // Returns a function that unregisters
  register: ( refetch: ( ) => unknown ) => ( ) => void;
  retryFailed: ( ) => void;
}

export const createRetryRegistry = ( ): RetryRegistry => {
  const refetches = new Set<( ) => unknown>( );
  return {
    register: refetch => {
      refetches.add( refetch );
      return ( ) => { refetches.delete( refetch ); };
    },
    retryFailed: ( ) => {
      refetches.forEach( refetch => { refetch( ); } );
    },
  };
};

// Without a provider, registering does nothing, so module tests don't need one
const RetryRegistryContext = createContext<RetryRegistry>( createRetryRegistry( ) );

interface Props {
  registry: RetryRegistry;
}

export const MatchV2RetryProvider = ( { registry, children }: PropsWithChildren<Props> ) => (
  <RetryRegistryContext.Provider value={registry}>{children}</RetryRegistryContext.Provider>
);

export const useRetryRegistry = ( ): RetryRegistry => useContext( RetryRegistryContext );
