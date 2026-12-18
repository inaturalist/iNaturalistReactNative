import { tailwindFontBold } from "appConstants/fontFamilies";
import Body4 from "components/SharedComponents/Typography/Body4";
import { View } from "components/styledComponents";
import React, { useMemo, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { I18nManager } from "react-native";
import Svg, {
  Circle, ClipPath, Defs, G, Line, Path, Rect,
} from "react-native-svg";
import { formatMonthName } from "sharedHelpers/dateAndTime";
import useTranslation from "sharedHooks/useTranslation";
import colors from "styles/tailwindColors";

import cardinalPath from "./cardinalPath";

const PLOT_HEIGHT = 100;
const DOT_RADIUS = 2.5;
const LINE_WIDTH = 2;
// Room for the curve to rise above the tallest month, which it does most when
// two months in a row tie for it
const TOP = 12;
// Room for half a dot below an empty month
const BASELINE = PLOT_HEIGHT - DOT_RADIUS;

interface Props {
  // How many observations there are in each month, January first
  counts: number[];
}

// A curve of how many observations there are in each month of the year, with
// the current month's label in bold
const SeasonalityChart = ( { counts }: Props ) => {
  const { t, i18n } = useTranslation( );
  const [width, setWidth] = useState( 0 );
  const [currentMonth] = useState( ( ) => new Date( ).getMonth( ) );
  const { isRTL } = I18nManager;

  const onLayout = ( { nativeEvent }: LayoutChangeEvent ) => {
    setWidth( nativeEvent.layout.width );
  };

  const max = Math.max( ...counts );
  const { points, curve, area } = useMemo( ( ) => {
    const columnWidth = width / counts.length;
    const monthPoints = counts.map( ( count, index ) => {
      const x = columnWidth * ( index + 0.5 );
      return {
        // The row of labels flips by itself in right-to-left languages, but
        // an SVG doesn't
        x: isRTL
          ? width - x
          : x,
        y: max === 0
          ? BASELINE
          : BASELINE - ( count / max ) * ( BASELINE - TOP ),
      };
    } );
    const line = cardinalPath( monthPoints );
    const firstX = monthPoints[0].x;
    const lastX = monthPoints[monthPoints.length - 1].x;
    return {
      points: monthPoints,
      curve: line,
      area: `${line}L${lastX},${BASELINE}L${firstX},${BASELINE}Z`,
    };
  }, [counts, isRTL, max, width] );

  return (
    <View
      testID="SeasonalityChart"
      accessible
      accessibilityRole="image"
      accessibilityLabel={t( "Observations-by-month--chart", {
        month: formatMonthName( counts.indexOf( max ), i18n ),
      } )}
      onLayout={onLayout}
    >
      <View style={{ height: PLOT_HEIGHT }}>
        {width > 0 && (
          <Svg width={width} height={PLOT_HEIGHT}>
            <Defs>
              {/* The curve can dip below empty months next to a busy one */}
              <ClipPath id="aboveBaseline">
                <Rect width={width} height={BASELINE + LINE_WIDTH / 2} />
              </ClipPath>
            </Defs>
            <G clipPath="url(#aboveBaseline)">
              <Path
                d={area}
                fill={colors.inatGreen}
                fillOpacity={0.15}
              />
              <Line
                x1={0}
                x2={width}
                y1={BASELINE}
                y2={BASELINE}
                stroke={colors.mediumGray}
                strokeWidth={1}
              />
              <Path
                testID="SeasonalityChart.curve"
                d={curve}
                fill="none"
                stroke={colors.inatGreen}
                strokeWidth={LINE_WIDTH}
              />
            </G>
            {points.map( ( { x, y } ) => (
              <Circle key={x} cx={x} cy={y} r={DOT_RADIUS} fill={colors.inatGreen} />
            ) )}
          </Svg>
        )}
      </View>
      <View className="flex-row mt-[3px]">
        {counts.map( ( _count, month ) => {
          const name = formatMonthName( month, i18n, "short" );
          return (
            // The padding is on a wrapper because Android ignores a Text's own
            // padding when it shrinks to fit, and cuts off the last letter
            <View key={name} className="flex-1 px-px">
              <Body4
                // Twelve labels share the width, so there's no room to grow with
                // the system's text size, and long names shrink to fit
                maxFontSizeMultiplier={1}
                numberOfLines={1}
                adjustsFontSizeToFit
                className={month === currentMonth
                  ? `text-center ${tailwindFontBold}`
                  : "text-center"}
              >
                {name.replace( /^([^.]+)\.$/, "$1" ).toLocaleUpperCase( i18n.language )}
              </Body4>
            </View>
          );
        } )}
      </View>
    </View>
  );
};

export default SeasonalityChart;
