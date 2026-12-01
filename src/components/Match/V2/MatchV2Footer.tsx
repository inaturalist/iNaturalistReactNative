import SaveDiscardButtons from "components/Match/SaveDiscardButtons";
import React from "react";

import { useMatchV2 } from "./MatchV2Context";

// Pinned below the scroll. MOB-2030 builds the real footer
const MatchV2Footer = ( ) => {
  const { actions } = useMatchV2( );
  return (
    <SaveDiscardButtons
      handlePress={action => (
        action === "save"
          ? actions.save( )
          : actions.discard( )
      )}
    />
  );
};

export default MatchV2Footer;
