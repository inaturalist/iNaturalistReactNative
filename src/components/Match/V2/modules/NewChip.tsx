import type { Loadable, MatchV2State } from "components/Match/V2/types";
import Chip from "components/SharedComponents/Chip";
import React from "react";
import { useTranslation } from "sharedHooks";

// Whether to show the New chip: an AI species-rank match, not a human ID, that
// the lookup says the person hasn't observed. Signed out or offline there's
// no lookup, so we will not show this chip
export const showsNewChip = (
  state: MatchV2State,
  hasUserObservedTaxon: Loadable<boolean>,
) => (
  state.kind === "species"
  && !state.isHuman
  && hasUserObservedTaxon.status === "success"
  && hasUserObservedTaxon.data === false
);

// MOB-2046
const NewChip = ( ) => {
  const { t } = useTranslation( );
  return (
    <Chip
      testID="MatchV2.newChip"
      variant="success"
      icon="sparkle"
      iconSize={9}
      text={t( "NEW" )}
    />
  );
};

export default NewChip;
