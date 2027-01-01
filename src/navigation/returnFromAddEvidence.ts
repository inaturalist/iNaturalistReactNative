import type {
  NoBottomTabStackScreenProps,
  SharedStackParamList,
} from "navigation/types";

type Navigation = NoBottomTabStackScreenProps<
  "Camera" | "PhotoLibrary" | "SoundRecorder"
>["navigation"];

export type AddEvidenceReturnScreen = "ObsEdit" | "Match";

// Leaves the camera, photo library or sound recorder for the screen that opened
// it to add evidence, whether or not anything was added. Match keeps its state
// (the chosen suggestion, for one) only if we go back to the same instance;
// navigate would push a second one
const returnFromAddEvidence = (
  navigation: Navigation,
  lastScreen: AddEvidenceReturnScreen,
  obsEditParams?: SharedStackParamList["ObsEdit"],
) => {
  if ( lastScreen === "Match" ) {
    navigation.popTo( "Match", undefined, { merge: true } );
    return;
  }
  if ( lastScreen === "ObsEdit" ) {
    navigation.navigate( "ObsEdit", obsEditParams );
  }
};

export default returnFromAddEvidence;
