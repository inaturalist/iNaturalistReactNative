import { CachesDirectoryPath } from "@dr.pogodin/react-native-fs";
import { useNavigation, useRoute } from "@react-navigation/native";
import MediaViewerModal from "components/MediaViewer/MediaViewerModal";
import {
  Body1,
  Body2,
  BottomSheet,
  INatIconButton,
  List2,
  MediaNavButtons,
  P,
  WarningSheet,
} from "components/SharedComponents";
import { TopAndBottomInsetViewWrapper } from "components/SharedComponents/ViewWrapper";
import { View } from "components/styledComponents";
import returnFromAddEvidence from "navigation/returnFromAddEvidence";
import type { NoBottomTabStackScreenProps } from "navigation/types";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform, StatusBar } from "react-native";
import type { AudioSet } from "react-native-nitro-sound";
import {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  OutputFormatAndroidType,
} from "react-native-nitro-sound";
import Observation from "realmModels/Observation";
import ObservationSound from "realmModels/ObservationSound";
import useFeatureFlag from "sharedHooks/useFeatureFlag";
import useLayoutPrefs from "sharedHooks/useLayoutPrefs";
import useNitroSound from "sharedHooks/useNitroSound";
import useTranslation from "sharedHooks/useTranslation";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import { SCREEN_AFTER_PHOTO_EVIDENCE } from "stores/createLayoutSlice";
import useStore from "stores/useStore";
import colors from "styles/tailwindColors";
import * as uuid from "uuid";

// Explicit Android settings: AAC in MPEG-4 at 44.1 kHz so bird song isn't cut
// off. iOS uses nitro-sound's default (AAC, 48 kHz).
const ANDROID_AUDIO_SET: AudioSet = {
  AudioSourceAndroid: AudioSourceAndroidType.MIC,
  AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
  OutputFormatAndroid: OutputFormatAndroidType.MPEG_4,
  AudioSamplingRate: 44100,
  AudioEncodingBitRate: 192000,
  AudioChannels: 1,
};

const INITIAL_SOUND = {
  // recording
  recordSecs: 0,
  recordTime: "00:00",
};

const NOT_STARTED = "notStarted";
const RECORDING = "recording";
const STOPPED = "stopped";

type RecorderStatus = typeof NOT_STARTED | typeof RECORDING | typeof STOPPED;

// [position in ms, metering in dB]
type MeteringSample = [number, number | undefined];

export const MAX_SOUNDS_ALLOWED = 20;

const SoundRecorder = ( ) => {
  const audioRecorderPlayer = useNitroSound( );
  const [mediaViewerVisible, setMediaViewerVisible] = useState( false );
  const setObservations = useStore( state => state.setObservations );
  const navigation = useNavigation<NoBottomTabStackScreenProps<"SoundRecorder">["navigation"]>( );
  const { params } = useRoute<NoBottomTabStackScreenProps<"SoundRecorder">["route"]>( );
  const { t } = useTranslation();
  const [sound, setSound] = useState( INITIAL_SOUND );
  const [uri, setUri] = useState<string | null>( null );
  const [helpShown, setHelpShown] = useState( false );
  const [exitWarningShown, setExitWarningShown] = useState( false );
  const [resetWarningShown, setResetWarningShown] = useState( false );
  const meteringHistory = useRef<MeteringSample[]>( [] );
  const currentObservation = useStore( state => state.currentObservation );
  const observations = useStore( state => state.observations );
  const currentObservationIndex = useStore( state => state.currentObservationIndex );
  const updateObservations = useStore( state => state.updateObservations );
  const { isDefaultMode, screenAfterPhotoEvidence } = useLayoutPrefs( );
  const matchV2Enabled = useFeatureFlag( FeatureFlag.MatchV2Enabled );

  const [status, setStatus] = useState<RecorderStatus>( NOT_STARTED );

  useEffect( ( ) => {
    audioRecorderPlayer.setSubscriptionDuration( 0.09 ); // optional. Default is 0.1
  }, [audioRecorderPlayer] );

  const addSound = async ( ) => {
    // Type guard; unreachable in practice since confirm is hidden until a sound is recorded
    if ( !uri ) return;
    if ( !params.addEvidence ) {
      // New observation with sound
      const newObservation = await Observation.createObsWithSoundPath( uri );
      setObservations( [newObservation] );
    } else {
      // Add new sounds to existing observation
      const obsSound = await ObservationSound.new( uri );
      const updatedCurrentObservation = Observation
        .appendObsSounds( [obsSound], currentObservation );

      const updatedObservations = [...observations];
      updatedObservations[currentObservationIndex] = updatedCurrentObservation;
      updateObservations( updatedObservations );
    }
  };

  const resetRecording = useCallback( ( ) => {
    setSound( INITIAL_SOUND );
    setUri( null );
    setStatus( NOT_STARTED );
    meteringHistory.current = [];
  }, [
  ] );

  const startRecording = useCallback( async () => {
    // Record into the cache directory, like the previous recorder did. Without
    // a path, nitro-sound writes to Documents, where discarded recordings
    // would never be cleaned up.
    const cachedFile = await audioRecorderPlayer.startRecorder(
      `${CachesDirectoryPath}/sound-${uuid.v4( )}.m4a`,
      Platform.OS === "android"
        ? ANDROID_AUDIO_SET
        : undefined,
      true,
    );
    setStatus( RECORDING );
    audioRecorderPlayer.addRecordBackListener( e => {
      setSound( {
        ...sound,
        recordSecs: e.currentPosition,
        recordTime: audioRecorderPlayer.mmss( Math.floor( e.currentPosition / 1000 ) ),
      } );
      meteringHistory.current.push( [e.currentPosition, e.currentMetering] );
      if ( meteringHistory.current.length > 200 ) {
        meteringHistory.current = meteringHistory.current.slice(
          meteringHistory.current.length - 200,
          meteringHistory.current.length,
        );
      }
    } );
    setUri( cachedFile );
  }, [audioRecorderPlayer, meteringHistory, sound] );

  const stopRecording = useCallback( async () => {
    try {
      await audioRecorderPlayer.stopRecorder();
      setStatus( STOPPED );
      audioRecorderPlayer.removeRecordBackListener();
      setSound( {
        ...sound,
        recordSecs: 0,
      } );
    } catch ( e ) {
      console.warn( "couldn't stop sound recorder:", e );
    }
  }, [audioRecorderPlayer, sound] );

  // A new sound observation goes to Match V2 wherever the camera would go to
  // Match. Otherwise it goes to ObsEdit.
  const goesToMatch = !params.addEvidence
    && matchV2Enabled
    && ( isDefaultMode || screenAfterPhotoEvidence === SCREEN_AFTER_PHOTO_EVIDENCE.MATCH );

  const navToNextScreen = async ( ) => {
    await stopRecording( );
    await addSound( );
    if ( goesToMatch ) {
      navigation.push( "Match", { lastScreen: "SoundRecorder" } );
    } else {
      returnFromAddEvidence(
        navigation,
        params.lastScreen === "Match"
          ? "Match"
          : "ObsEdit",
      );
    }
  };

  const renderCaptureButton = ( ) => {
    if ( status === "recording" ) {
      return (
        <INatIconButton
          onPress={stopRecording}
          backgroundColor={colors.warningRed}
          color={colors.white}
          size={33}
          icon="stop"
          accessibilityLabel={t( "Stop-verb" )}
          accessibilityHint={t( "Stops-recording-sound" )}
          width={74}
          height={74}
          mode="contained"
        />
      );
    } if ( status === STOPPED ) {
      return (
        <INatIconButton
          className="pl-[5px]"
          onPress={() => setMediaViewerVisible( true )}
          backgroundColor={colors.darkGray}
          color={colors.white}
          size={24}
          icon="play"
          accessibilityLabel={t( "Record-verb" )}
          accessibilityHint={t( "Starts-recording-sound" )}
          width={74}
          height={74}
          mode="contained"
        />
      );
    }
    return (
      <INatIconButton
        onPress={startRecording}
        backgroundColor={colors.warningRed}
        color={colors.white}
        size={42}
        icon="microphone"
        accessibilityLabel={t( "Record-verb" )}
        accessibilityHint={t( "Starts-recording-sound" )}
        width={74}
        height={74}
        mode="contained"
      />
    );
  };

  const sounds = uri
    ? [{ file_url: uri, hidden: false }]
    : [];

  const helpText = useMemo( ( ) => {
    if ( status === RECORDING ) return t( "Recording-sound" );
    if ( status === STOPPED ) return t( "Recording-stopped-Tap-to-play-the-current-recording" );
    return null;
  }, [status, t] );

  const onBack = () => {
    if ( params.addEvidence ) {
      returnFromAddEvidence(
        navigation,
        params.lastScreen === "Match"
          ? "Match"
          : "ObsEdit",
      );
    } else {
      navigation.navigate( "TabNavigator", {
        screen: "ObservationsTab",
        params: {
          screen: "ObsList",
        },
      } );
    }
  };

  return (
    <TopAndBottomInsetViewWrapper wrapperClassName="bg-black justify-between">
      <StatusBar barStyle="light-content" />
      <View className="flex-1 items-center justify-center">
        <View className="justify-center items-center w-full h-full">
          { status !== NOT_STARTED && (
            <View className="w-full h-full flex-row items-center overflow-hidden justify-end">
              { meteringHistory.current?.map( item => {
                const [position, metering] = item;
                if ( metering === undefined ) return null;
                return (
                  <View
                    key={`metering-${position}`}
                    className="m-0.5 bg-warningRed b-1 w-1 h-full rounded-full"
                    style={{
                      height: `${-100 / metering}%`,
                    }}
                  />
                );
              } )}
            </View>
          ) }
        </View>
        { status !== NOT_STARTED && (
          <View className="absolute bottom-5 h-[44px] justify-center">
            <Body2 className="text-white">
              {sound.recordTime}
            </Body2>
          </View>
        ) }
        { status !== RECORDING && (
          <View className="absolute left-5 bottom-5">
            <INatIconButton
              icon="help"
              onPress={( ) => setHelpShown( !helpShown )}
              accessibilityLabel={t( "Reset-verb" )}
              color="white"
            />
          </View>
        ) }
        { uri && status === STOPPED && (
          <View className="absolute right-5 bottom-5">
            <INatIconButton
              icon="rotate-right"
              onPress={( ) => setResetWarningShown( true )}
              accessibilityLabel={t( "Reset-verb" )}
              color="white"
            />
          </View>
        ) }
      </View>
      { helpText && (
        <View className="justify-center h-[60px]">
          <Body1 className="text-white text-center p-2">{helpText}</Body1>
        </View>
      ) }
      <MediaNavButtons
        onConfirm={navToNextScreen}
        onClose={( ) => {
          if ( uri ) {
            setExitWarningShown( true );
          } else {
            onBack();
          }
        }}
        mediaCaptured={!!uri}
        confirmHidden={status === RECORDING}
        closeHidden={status === RECORDING}
      >
        {renderCaptureButton( )}
      </MediaNavButtons>
      <MediaViewerModal
        showModal={mediaViewerVisible}
        onClose={( ) => setMediaViewerVisible( false )}
        sounds={sounds}
        autoPlaySound
      />
      <BottomSheet
        headerText="RECORDING SOUNDS"
        hidden={!helpShown}
        onPressClose={( ) => setHelpShown( false )}
      >
        <View className="m-[43px] mt-[20px]">
          <P>
            <Body1>{t( "sound-recorder-help-One-organism" )}</Body1>
            <List2>{t( "sound-recorder-help-Try-to-isolate" )}</List2>
          </P>
          <P>
            <Body1>{t( "sound-recorder-help-Stop-moving" )}</Body1>
            <List2>{t( "sound-recorder-help-Make-sure" )}</List2>
          </P>
          <P>
            <Body1>{t( "sound-recorder-help-Get-closer" )}</Body1>
            <List2>{t( "sound-recorder-help-Get-as-close-as-you-can" )}</List2>
          </P>
          <P>
            <Body1>{t( "sound-recorder-help-Keep-it-short" )}</Body1>
            <List2>{t( "sound-recorder-help-A-recording-of" )}</List2>
          </P>
        </View>
      </BottomSheet>
      <WarningSheet
        hidden={!exitWarningShown}
        headerText={t( "DISCARD-SOUND--question" )}
        text={t( "By-exiting-your-recorded-sound-will-not-be-saved" )}
        confirm={onBack}
        onPressClose={( ) => setExitWarningShown( false )}
        buttonText={t( "DISCARD-RECORDING" )}
        loading={false}
      />
      <WarningSheet
        hidden={!resetWarningShown}
        headerText={t( "RESET-SOUND-header" )}
        text={t( "Would-you-like-to-discard-your-current-recording-and-start-over" )}
        confirm={( ) => {
          resetRecording( );
          setResetWarningShown( false );
        }}
        onPressClose={( ) => setResetWarningShown( false )}
        buttonText={t( "RESET-RECORDING" )}
        loading={false}
      />
    </TopAndBottomInsetViewWrapper>
  );
};

export default SoundRecorder;
