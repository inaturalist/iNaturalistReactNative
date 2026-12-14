import { useEffect, useState } from "react";
import { selectFeatureFlagsSettled } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";

// The longest a launch waits on /v2/feature_flags before going ahead with
// the hard-coded default
export const ONBOARDING_FLAG_MAX_WAIT_MS = 2000;

// True from mount until the flags request finishes or fails, or the wait runs
// out. Never true again after that, so the refetch at login doesn't count.
// On a first launch the onboarding stack mounts with the app, so the wait is
// timed from launch
const useOnboardingFlagPending = ( ): boolean => {
  const settled = useStore( selectFeatureFlagsSettled );
  const [waitOver, setWaitOver] = useState( settled );

  useEffect( ( ) => {
    const endWait = ( ) => setWaitOver( true );
    const timer = setTimeout( endWait, ONBOARDING_FLAG_MAX_WAIT_MS );
    const unsubscribe = useStore.subscribe( state => {
      if ( selectFeatureFlagsSettled( state ) ) endWait( );
    } );
    if ( selectFeatureFlagsSettled( useStore.getState( ) ) ) endWait( );
    return ( ) => {
      clearTimeout( timer );
      unsubscribe( );
    };
  }, [] );

  return !settled && !waitOver;
};

export default useOnboardingFlagPending;
