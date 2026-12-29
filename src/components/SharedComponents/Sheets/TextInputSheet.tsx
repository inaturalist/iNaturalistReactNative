import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import type { ApiUser } from "api/types";
import { fontRegular } from "appConstants/fontFamilies";
import {
  Body3, BottomSheet, Button,
  MentionTextInput,
} from "components/SharedComponents";
import { View } from "components/styledComponents";
import type { TFunction } from "i18next";
import React, { useMemo, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Keyboard } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useKeyboardInfo from "sharedHooks/useKeyboardInfo";
import useTranslation from "sharedHooks/useTranslation";
import colors from "styles/tailwindColors";

// Optimized to maximize input size while minimizing post-render height
// adjustments for for iPhone 13 and taller screens. Shorter screens
// (e.g. iPhone SE) will jerk around a bit to avoid the top inset
const TARGET_INPUT_HEIGHT = 220;

interface Props {
  buttonText?: string;
  confirm: ( input: string | undefined ) => boolean | void;
  description?: string;
  mentionsEnabled?: boolean;
  // Users to suggest for @mentions, e.g. current participants on an observation
  mentionSuggestions?: ApiUser[];
  onPressClose: ( ) => void;
  headerText: string;
  initialInput?: string;
  maxLength?: number;
  placeholder?: string;
  textInputStyle?: object;
}

const CharLimit = ( { current = 0, limit = 1, t }: {
  current?: number;
  limit?: number;
  t: TFunction;
} ) => {
  let currentColor = "text-darkGrayDisabled";
  if ( current / limit >= 1 ) {
    currentColor = "text-warningRed";
  } else if ( current / limit > 0.9 ) {
    currentColor = "text-warningRedDisabled";
  }
  return (
    <View className="flex-row gap-x-1">
      <Body3 className={`${currentColor}`}>
        { t( "Intl-number", { val: current } ) }
      </Body3>
      <Body3 className="text-darkGrayDisabled">
        /
      </Body3>
      <Body3 className="text-darkGrayDisabled">
        { t( "Intl-number", { val: limit } ) }
      </Body3>
    </View>
  );
};

const TextInputSheet = ( {
  buttonText,
  confirm,
  description,
  mentionsEnabled = false,
  mentionSuggestions,
  onPressClose,
  headerText,
  initialInput,
  maxLength,
  placeholder,
  textInputStyle,
}: Props ) => {
  const [input, setInput] = useState( initialInput );
  const { t } = useTranslation( );
  const { nonKeyboardHeight } = useKeyboardInfo( TARGET_INPUT_HEIGHT );
  const { top: topInset } = useSafeAreaInsets( );
  const [sheetHeight, setSheetHeight] = useState( 0 );

  // disable if user hasn't changed existing text
  const confirmButtonDisabled = initialInput === input || ( !input && !initialInput );

  const inputStyle = useMemo( ( ) => ( {
    height: Math.min(
      TARGET_INPUT_HEIGHT - ( sheetHeight - nonKeyboardHeight ) - topInset,
      TARGET_INPUT_HEIGHT,
    ),
    fontFamily: fontRegular,
    fontSize: 14,
    lineHeight: 17,
    color: colors.darkGray,
    textAlignVertical: "top",
  } ), [
    nonKeyboardHeight,
    sheetHeight,
    topInset,
  ] );

  const dismissKeyboardAndClose = ( ) => {
    Keyboard.dismiss( );
    onPressClose( );
  };

  return (
    <BottomSheet
      onPressClose={dismissKeyboardAndClose}
      headerText={headerText}
      keyboardShouldPersistTaps="always"
      onLayout={( event: LayoutChangeEvent ) => {
        const { height } = event.nativeEvent.layout;
        // Only do this once. Device height isn't going to change
        if ( sheetHeight === 0 ) {
          setSheetHeight( height );
        }
      }}
      scrollEnabled={false}
      enablePanDownToClose={false}
      enableContentPanningGesture={false}
    >
      <View className="p-5 pb-0">
        { description && description.length > 0 && (
          <View className="p-3 pt-0">
            <Body3 className="text-center">{ description }</Body3>
          </View>
        ) }
        <View className="border rounded-lg border-lightGray p-3 pt-1">
          {mentionsEnabled
            ? (
              <MentionTextInput
                InputComponent={BottomSheetTextInput}
                accessibilityLabel="Text input field"
                autoFocus
                currentValue={input ?? ""}
                keyboardType="default"
                maxLength={maxLength}
                maxFontSizeMultiplier={2}
                multiline
                onChangeText={setInput}
                placeholder={placeholder}
                style={[inputStyle, textInputStyle]}
                suggestedUsers={mentionSuggestions}
                testID="TextInputSheet.notes"
                defaultValue={initialInput ?? ""}
              />
            )
            : (
              <BottomSheetTextInput
                accessibilityLabel="Text input field"
                autoFocus
                keyboardType="default"
                maxLength={maxLength}
                maxFontSizeMultiplier={2}
                multiline
                onChangeText={setInput}
                placeholder={placeholder}
                style={[inputStyle, textInputStyle]}
                testID="TextInputSheet.notes"
                defaultValue={initialInput ?? ""}
              />
            )}
          { maxLength && (
            <View className="flex-row">
              <CharLimit current={input?.length} limit={maxLength} t={t} />
            </View>
          ) }
        </View>
        <Button
          testID="TextInputSheet.confirm"
          className="mt-5"
          disabled={confirmButtonDisabled}
          level="primary"
          text={buttonText || t( "DONE" )}
          onPress={() => {
            // If the confirm() callback returns false, something went wrong
            // and the user may need to edit the text or do something else
            // before we close the sheet
            // TODO: confirm is async in some cases
            if ( confirm( input ) !== false ) {
              dismissKeyboardAndClose( );
            }
          }}
        />
      </View>
    </BottomSheet>
  );
};

export default TextInputSheet;
