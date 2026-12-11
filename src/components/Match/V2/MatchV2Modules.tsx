import { View } from "components/styledComponents";
import React from "react";

import { useMatchV2 } from "./MatchV2Context";
import MODULES from "./moduleRegistry";
import getModuleOrder from "./modules";

// The list owns the gaps between modules, so modules set no outer margins
const MatchV2Modules = ( ) => {
  const { state } = useMatchV2( );
  return (
    <View className="gap-6 pb-6">
      {getModuleOrder( state )
        .map( key => MODULES[key] )
        .filter( module => module.isVisible( state ) )
        .map( ( { key, Component } ) => <Component key={key} /> )}
    </View>
  );
};

export default MatchV2Modules;
