import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import returnFromAddEvidence from "navigation/returnFromAddEvidence";
import type { NoBottomTabStackScreenProps } from "navigation/types";
import {
  useCallback,
  useState,
} from "react";
import {
  BackHandler,
} from "react-native";
import useExitObservationFlow from "sharedHooks/useExitObservationFlow";

const useBackPress = ( shouldShowDiscardSheet: boolean ) => {
  const navigation = useNavigation<NoBottomTabStackScreenProps<"Camera">["navigation"]>( );
  const { params } = useRoute<NoBottomTabStackScreenProps<"Camera">["route"]>( );
  const exitObservationFlow = useExitObservationFlow( );

  const [showDiscardSheet, setShowDiscardSheet] = useState( false );

  const navigateBackOrExitFlow = useCallback( ( ) => {
    if ( params?.addEvidence ) {
      returnFromAddEvidence(
        navigation,
        params?.lastScreen === "Match"
          ? "Match"
          : "ObsEdit",
      );
    } else {
      exitObservationFlow( );
    }
  }, [
    exitObservationFlow,
    navigation,
    params?.addEvidence,
    params?.lastScreen,
  ] );

  const handleBackButtonPress = useCallback( ( ) => {
    if ( shouldShowDiscardSheet ) {
      setShowDiscardSheet( true );
    } else {
      navigateBackOrExitFlow( );
    }
  }, [
    navigateBackOrExitFlow,
    setShowDiscardSheet,
    shouldShowDiscardSheet,
  ] );

  useFocusEffect(
    // note: cannot use navigation.addListener to trigger bottom sheet in tab navigator
    // since the screen is unfocused, not removed from navigation
    useCallback( ( ) => {
      // make sure an Android user cannot back out and accidentally discard photos
      const onBackPress = ( ) => {
        handleBackButtonPress( );
        return true;
      };

      const backHandler = BackHandler.addEventListener( "hardwareBackPress", onBackPress );

      return ( ) => backHandler.remove( );
    }, [handleBackButtonPress] ),
  );

  return {
    handleBackButtonPress,
    navigateBackOrExitFlow,
    setShowDiscardSheet,
    showDiscardSheet,
  };
};

export default useBackPress;
