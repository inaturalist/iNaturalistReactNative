import { tailwindFontBold } from "appConstants/fontFamilies";
import { Body3 } from "components/SharedComponents";
import { Pressable, View } from "components/styledComponents";
import React from "react";
import { useTranslation } from "sharedHooks";

interface Props {
  captive: boolean;
  onChange: ( captive: boolean ) => void;
}

const WildStatusToggle = ( { captive, onChange }: Props ) => {
  const { t } = useTranslation( );
  const options = [
    { value: false, label: t( "Wild" ), testID: "MatchV2.wildStatus.wild" },
    {
      value: true,
      label: t( "Captive-cultivated--wild-status-toggle" ),
      testID: "MatchV2.wildStatus.captive",
    },
  ];

  return (
    <View
      className="flex-row gap-0.5 p-0.5 rounded-lg bg-white border border-lightGray"
      accessibilityRole="radiogroup"
      accessibilityLabel={t( "Wild-status--match" )}
    >
      {options.map( ( { value, label, testID } ) => {
        const selected = value === captive;
        return (
          <Pressable
            key={testID}
            testID={testID}
            className={`px-2.5 py-1.5 rounded-md ${selected
              ? "bg-darkGray"
              : ""}`}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            onPress={( ) => {
              if ( !selected ) onChange( value );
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

export default WildStatusToggle;
