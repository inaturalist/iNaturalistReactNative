import { tailwindFontBold } from "appConstants/fontFamilies";
import Body3 from "components/SharedComponents/Typography/Body3";
import { Pressable, View } from "components/styledComponents";
import React from "react";

export interface SegmentedControlOption<T> {
  value: T;
  label: string;
  testID?: string;
}

interface Props<T> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: ( value: T ) => void;
  accessibilityLabel: string;
}

const SegmentedControl = <T, >( props: Props<T> ) => {
  const {
    options, value, onChange, accessibilityLabel,
  } = props;

  return (
    <View
      className="flex-row gap-0.5 p-0.5 rounded-lg bg-white border border-lightGray"
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map( ( { value: optionValue, label, testID } ) => {
        const selected = optionValue === value;
        return (
          <Pressable
            key={testID || label}
            testID={testID}
            className={`px-2.5 py-1.5 rounded-md ${selected
              ? "bg-darkGray"
              : ""}`}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            onPress={( ) => {
              if ( !selected ) onChange( optionValue );
            }}
          >
            <Body3 className={`${tailwindFontBold} ${selected
              ? "text-white"
              : ""}`}
            >
              {label}
            </Body3>
          </Pressable>
        );
      } )}
    </View>
  );
};

export default SegmentedControl;
