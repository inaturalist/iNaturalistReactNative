import classnames from "classnames";
import StackedPhotosGlyph from "components/SharedComponents/StackedPhotosGlyph";
import { Pressable, View } from "components/styledComponents";
import React from "react";
import { PixelRatio } from "react-native";
import { Path } from "react-native-svg";
import { useTranslation } from "sharedHooks";
import { dropShadow } from "styles/global";
import colors from "styles/tailwindColors";

// Same as PhotoCount, which it sits next to
const BASE_DIM = 24;

interface Props {
  // Places the button. Its 10px of padding counts toward the gap around the glyph
  className?: string;
  onPress: ( ) => void;
}

const AddMediaButton = ( { className, onPress }: Props ) => {
  const { t } = useTranslation( );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t( "Add-evidence" )}
      accessibilityHint={t( "Shows-options-for-adding-photos-or-sounds" )}
      className={classnames( "p-[10px]", className )}
      onPress={onPress}
      testID="PhotosLayout.addMedia"
    >
      <View style={dropShadow}>
        <StackedPhotosGlyph size={PixelRatio.getFontScale( ) * BASE_DIM}>
          <Path
            // eslint-disable-next-line max-len
            d="M11 11C11.3488 11 11.6342 11.2715 11.6565 11.6146L11.6579 11.6579L11.6576 15.3421H15.3421C15.7055 15.3421 16 15.6367 16 16C16 16.3488 15.7285 16.6342 15.3854 16.6565L15.3421 16.6579H11.6576L11.6579 20.3421C11.6579 20.7055 11.3633 21 11 21C10.6512 21 10.3658 20.7285 10.3435 20.3854L10.3421 20.3421L10.3418 16.6579H6.65789C6.29455 16.6579 6 16.3633 6 16C6 15.6512 6.27146 15.3658 6.61464 15.3435L6.65789 15.3421H10.3418L10.3421 11.6579C10.3421 11.2945 10.6367 11 11 11Z"
            // The exported path includes the design's shadow margin
            transform="translate(-2, -1)"
            fill={colors.darkGray}
            stroke={colors.darkGray}
            strokeWidth={0.5}
          />
        </StackedPhotosGlyph>
      </View>
    </Pressable>
  );
};

export default AddMediaButton;
