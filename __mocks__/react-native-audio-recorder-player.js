export const AudioSourceAndroidType = { MIC: 1, VOICE_RECOGNITION: 6, UNPROCESSED: 9 };
export const OutputFormatAndroidType = { MPEG_4: 2 };
export const AudioEncoderAndroidType = { AAC: 3 };

export default class MockAudioRecorderPlayer {
  // This is just a mock so this rule isn't helping much
  // eslint-disable-next-line class-methods-use-this, @typescript-eslint/no-empty-function
  setSubscriptionDuration( ) { }
}
