import Chip from "components/SharedComponents/Chip";
import React from "react";
import { useTranslation } from "sharedHooks";

// tells the user their observation is missing photo or sound evidence,location, or date
const MissingDataChip = ( ) => {
  const { t } = useTranslation( );
  return (
    <Chip
      testID="MatchV2.missingDataChip"
      variant="warning"
      icon="triangle-exclamation"
      text={t( "MISSING-DATA" )}
    />
  );
};

export default MissingDataChip;
