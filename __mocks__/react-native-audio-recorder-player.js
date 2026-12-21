export const AudioSourceAndroidType = { MIC: 1, VOICE_RECOGNITION: 6, UNPROCESSED: 9 };
export const OutputFormatAndroidType = { MPEG_4: 2 };
export const AudioEncoderAndroidType = { AAC: 3 };

// Not a file:// URI, so Sound.new keeps it as is instead of moving the file
export const MOCK_RECORDING_PATH = "/mock/recording.m4a";

/* eslint-disable class-methods-use-this, @typescript-eslint/no-empty-function */
// This is just a mock so class-methods-use-this isn't helping much
export default class MockAudioRecorderPlayer {
  setSubscriptionDuration( ) { }

  async startRecorder( ) { return MOCK_RECORDING_PATH; }

  async stopRecorder( ) { return MOCK_RECORDING_PATH; }

  addRecordBackListener( ) { }

  removeRecordBackListener( ) { }

  mmss( secs ) { return `00:${String( secs ).padStart( 2, "0" )}`; }
}
/* eslint-enable class-methods-use-this, @typescript-eslint/no-empty-function */
