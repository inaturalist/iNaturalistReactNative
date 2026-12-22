import { useNavigation, useRoute } from "@react-navigation/native";
import { ActivityIndicator } from "components/SharedComponents";
import React, { useEffect } from "react";

import ActivityIndicatorDemo from "./UiLibrary/ActivityIndicatorDemo";
import Buttons from "./UiLibrary/Buttons";
import FloatingActionBarDemo from "./UiLibrary/FloatingActionBarDemo";
import Icons from "./UiLibrary/Icons";
import MatchV2FixturesDemo from "./UiLibrary/MatchV2FixturesDemo";
import Misc from "./UiLibrary/Misc";
import ObsGridItemDemo from "./UiLibrary/ObsGridItemDemo";
import ObsListItemDemo from "./UiLibrary/ObsListItemDemo";
import PivotCardsDemo from "./UiLibrary/PivotCardsDemo";
import TaxonGridItemDemo from "./UiLibrary/TaxonGridItemDemo";
import TaxonResultDemo from "./UiLibrary/TaxonResultDemo";
import Typography from "./UiLibrary/Typography";

const LIBRARY = {
  ActivityIndicatorDemo,
  Buttons,
  FloatingActionBarDemo,
  Icons,
  MatchV2FixturesDemo,
  Misc,
  ObsGridItemDemo,
  ObsListItemDemo,
  PivotCardsDemo,
  TaxonGridItemDemo,
  TaxonResultDemo,
  Typography,
};

const UiLibraryItem = ( ) => {
  const navigation = useNavigation( );
  const { params } = useRoute( );
  useEffect(
    ( ) => navigation.setOptions( { title: params.title } ),
    [navigation, params.title],
  );

  const Component = LIBRARY[params.component];
  if ( typeof Component !== "function" ) {
    return <ActivityIndicator />;
  }

  return <Component />;
};

export default UiLibraryItem;
