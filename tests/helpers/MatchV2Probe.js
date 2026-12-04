import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import { useEffect } from "react";

// Stands in for the Match V2 screen and hands the test what its modules would
// read: state, data, and the container's actions
const MatchV2Probe = ( ) => {
  const value = useMatchV2( );
  useEffect( ( ) => {
    global.matchV2Probe = value;
  } );
  return null;
};

export default MatchV2Probe;
