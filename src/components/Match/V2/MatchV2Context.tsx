import type { PropsWithChildren } from "react";
import React, { createContext, useContext, useMemo } from "react";

import type {
  MatchV2Actions, MatchV2Data, MatchV2Observation, MatchV2State,
} from "./types";

interface MatchV2Value {
  state: MatchV2State;
  data: MatchV2Data;
  observation: MatchV2Observation;
  actions: MatchV2Actions;
}

const MatchV2Context = createContext<MatchV2Value | null>( null );

export const MatchV2Provider = ( {
  state,
  data,
  observation,
  actions,
  children,
}: PropsWithChildren<MatchV2Value> ) => {
  const value = useMemo(
    ( ) => ( {
      state, data, observation, actions,
    } ),
    [state, data, observation, actions],
  );
  return <MatchV2Context.Provider value={value}>{children}</MatchV2Context.Provider>;
};

export const useMatchV2 = ( ): MatchV2Value => {
  const value = useContext( MatchV2Context );
  if ( !value ) throw new Error( "useMatchV2 must be used inside MatchV2Provider" );
  return value;
};
