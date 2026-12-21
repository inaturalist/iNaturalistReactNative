import SegmentedControl from "components/SharedComponents/SegmentedControl";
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
    <SegmentedControl
      options={options}
      value={captive}
      onChange={onChange}
      accessibilityLabel={t( "Wild-status--match" )}
    />
  );
};

export default WildStatusToggle;
