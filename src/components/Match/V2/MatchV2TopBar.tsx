import { INatIconButton } from "components/SharedComponents";
import React from "react";
import { I18nManager } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "sharedHooks";
import { dropShadow } from "styles/global";

import { useMatchV2 } from "./MatchV2Context";

const BUTTON_CLASS = "absolute bg-white rounded-full w-[46px] h-[46px]";

// Floats over the photos, just below the status bar, and stays put while the
// modules scroll
const MatchV2TopBar = ( ) => {
  const insets = useSafeAreaInsets( );
  const { t } = useTranslation( );
  const { actions } = useMatchV2( );
  const top = insets.top + 15;
  return (
    <>
      <INatIconButton
        testID="MatchV2.back"
        icon="chevron-left"
        size={22}
        className={`${BUTTON_CLASS} left-[15px]`}
        // The circle is symmetric, so flipping the whole button flips only the arrow
        style={{
          ...dropShadow,
          top,
          ...( I18nManager.isRTL && { transform: [{ scaleX: -1 }] } ),
        }}
        accessibilityLabel={t( "Go-back" )}
        onPress={actions.goBack}
      />
      <INatIconButton
        testID="MatchV2.edit"
        icon="pencil"
        size={22}
        className={`${BUTTON_CLASS} right-[15px]`}
        style={{ ...dropShadow, top }}
        accessibilityLabel={t( "Edit" )}
        onPress={actions.editObservation}
      />
    </>
  );
};

export default MatchV2TopBar;
