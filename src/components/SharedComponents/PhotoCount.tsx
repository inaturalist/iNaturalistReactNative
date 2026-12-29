import classnames from "classnames";
import { Body3, INatIcon } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import { I18nManager, PixelRatio } from "react-native";
import { useTheme } from "react-native-paper";
import { useTranslation } from "sharedHooks";
import { dropShadow } from "styles/global";

import StackedPhotosGlyph from "./StackedPhotosGlyph";

const BASE_DIM = 24;

interface Props {
  count: number;
}

const PhotoCount = ( { count }: Props ) => {
  const { t } = useTranslation( );
  const { isRTL } = I18nManager;
  const theme = useTheme( );
  const fontScale = PixelRatio.getFontScale();
  const dim = fontScale * BASE_DIM;
  const maxFontScale = Math.ceil( fontScale );
  if ( count === 0 ) {
    return <INatIcon name="noevidence" size={dim} color={theme.colors.inverseOnSurface} />;
  }

  let photoCount = count;
  if ( count > 99 ) {
    photoCount = 99;
  }

  return (
    <View
      style={dropShadow}
      testID="photo-count"
    >
      <Body3
        className={classnames(
          "absolute z-10",
          "bottom-0",
          isRTL
            ? "right-0"
            : "left-0",
          "text-center",
        )}
        style={{
          width: dim * 0.74,
          height: dim * 0.74,
        }}
        maxFontSizeMultiplier={maxFontScale}
      >
        {t( "Intl-number", { val: photoCount } )}
      </Body3>
      <StackedPhotosGlyph size={dim} />
    </View>
  );
};

export default PhotoCount;
