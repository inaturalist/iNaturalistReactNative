import type { PropsWithChildren } from "react";
import React from "react";
import Svg, { Path } from "react-native-svg";
import colors from "styles/tailwindColors";

interface Props extends PropsWithChildren {
  size: number;
}

// Two stacked white cards. SVG children draw on the front card, in the same
// 24 x 24 viewBox
const StackedPhotosGlyph = ( { children, size }: Props ) => (
  <Svg
    height={size}
    width={size}
    viewBox="0 0 24 24"
    fill="none"
    // Following property is not typed
    // https://github.com/software-mansion/react-native-svg/issues/1638
    xmlns="http://www.w3.org/2000/svg"
  >
    <Path
      fillRule="nonzero"
      clipRule="evenodd"
      d="M4 5.818a4 4 0 00-4 4V20a4 4 0 004 4h10.182a4 4 0 004-4V9.818a4 4 0 00-4-4z"
      fill={colors.white}
    />
    <Path
      // eslint-disable-next-line max-len
      d="M15.364 3.636h-9.53A4 4 0 019.818 0H20a4 4 0 014 4v10.182a4 4 0 01-3.636 3.984v-9.53a5 5 0 00-5-5z"
      fill={colors.white}
      clipRule="evenodd"
      fillRule="nonzero"
    />
    {children}
  </Svg>
);

export default StackedPhotosGlyph;
