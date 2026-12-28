import {
  useEffect,
  useRef,
  useState,
} from "react";
import type { Sound } from "react-native-nitro-sound";
import { createSound } from "react-native-nitro-sound";

// Errors the native player and recorder reject with when there is nothing to
// act on: no player yet, a start replaced by a later one, or an instance
// disposed mid-call. None are worth surfacing to the user.
const IGNORABLE_SOUND_ERRORS = /No player instance|superseded|disposed/;

export const isIgnorableSoundError = ( error: unknown ) => error instanceof Error
  && IGNORABLE_SOUND_ERRORS.test( error.message );

// Gives the calling component its own native player/recorder, so one
// component's pause or stop can't affect another's sound. Released on unmount.
const useNitroSound = ( ): Sound => {
  const [sound, setSound] = useState<Sound>( createSound );
  const disposed = useRef( false );

  useEffect( ( ) => {
    // Fast Refresh runs the cleanup and then this effect again on the same
    // instance, which is disposed by then, so replace it
    if ( disposed.current ) {
      disposed.current = false;
      setSound( createSound( ) );
      return ( ) => undefined;
    }
    return ( ) => {
      disposed.current = true;
      sound.removePlayBackListener( );
      sound.removePlaybackEndListener( );
      sound.removeRecordBackListener( );
      // On Android, dispose() doesn't stop a playing or recording instance
      Promise.allSettled( [sound.stopPlayer( ), sound.stopRecorder( )] )
        .finally( ( ) => sound.dispose( ) );
    };
  }, [sound] );

  return sound;
};

export default useNitroSound;
