import classnames from "classnames";
import { View } from "components/styledComponents";
import React, { useEffect } from "react";
import { useWindowDimensions } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

// Line heights of Body3 and Body4, and the most InatText lets them grow
const TIP_LINE_HEIGHT = 18;
const AUTHOR_LINE_HEIGHT = 13.2;
const MAX_FONT_SCALE = 2;
const AUTHOR_ICON_SIZE = 14;

const PULSE_OPACITY = 0.5;
const PULSE_DURATION = 800;

const BAR_WIDTHS = ["w-full", "w-11/12", "w-full", "w-10/12", "w-7/12"];

interface Props {
  // The most lines a tip can have
  lines: number;
  // Pulses while it is, unless Reduce Motion is on: Reanimated doesn't start a
  // repeat that ends where it began
  isLoading: boolean;
}

// Stands in for an ID tip and its author, at the height of the longest tip
const IdTipSkeleton = ( { lines, isLoading }: Props ) => {
  const { fontScale } = useWindowDimensions( );
  const textScale = Math.min( fontScale, MAX_FONT_SCALE );

  const opacity = useSharedValue( 1 );
  useEffect( ( ) => {
    if ( isLoading ) {
      opacity.set( withRepeat(
        withTiming( PULSE_OPACITY, { duration: PULSE_DURATION } ),
        -1,
        true,
      ) );
    }
    return ( ) => {
      cancelAnimation( opacity );
      opacity.set( 1 );
    };
  }, [isLoading, opacity] );
  const pulseStyle = useAnimatedStyle( ( ) => ( { opacity: opacity.get( ) } ) );

  return (
    <Animated.View style={pulseStyle} testID="MatchV2.idTipSkeleton">
      <View className="gap-3">
        <View>
          {Array.from( { length: lines }, ( _, line ) => (
            <View
              key={line}
              className="justify-center"
              style={{ height: TIP_LINE_HEIGHT * textScale }}
            >
              <View
                className={classnames(
                  "h-[10px] rounded-full bg-lightGray",
                  BAR_WIDTHS[line % BAR_WIDTHS.length],
                )}
              />
            </View>
          ) )}
        </View>
        <View
          className="flex-row items-center gap-[5px]"
          style={{ height: Math.max( AUTHOR_ICON_SIZE, AUTHOR_LINE_HEIGHT * textScale ) }}
        >
          <View className="w-[14px] h-[14px] rounded-full bg-lightGray" />
          <View className="w-16 h-2 rounded-full bg-lightGray" />
        </View>
      </View>
    </Animated.View>
  );
};

export default IdTipSkeleton;
