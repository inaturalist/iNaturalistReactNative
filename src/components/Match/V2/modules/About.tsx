import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import { Body2, Heading3, UnderlinedLink } from "components/SharedComponents";
import { View } from "components/styledComponents";
import React from "react";
import htmlToPlainText from "sharedHelpers/htmlToPlainText";
import { logFirebaseEvent } from "sharedHelpers/tracking";
import { openExternalWebBrowser } from "sharedHelpers/util";
import { useTranslation } from "sharedHooks";

import { isIdentified } from "./visibility";

// The start of the taxon's Wikipedia summary, as plain text cut to four lines,
// and a link to the full article. Shows nothing until a summary has loaded,
// and keeps one that loaded if a retry fails
const About = ( ) => {
  const { t } = useTranslation( );
  const { data } = useMatchV2( );
  const taxon = data.taxon.data;
  const summary = htmlToPlainText( taxon?.wikipedia_summary );
  const wikipediaUrl = taxon?.wikipedia_url;

  if ( !summary ) return null;

  const openWikipedia = ( ) => {
    if ( !wikipediaUrl ) return;
    logFirebaseEvent( "open_wikipedia" );
    openExternalWebBrowser( wikipediaUrl );
  };

  return (
    <View testID="MatchV2.module.about" className="px-[15px] gap-[10px]">
      <Heading3>{t( "About--taxon" )}</Heading3>
      <Body2 testID="MatchV2.about.summary" numberOfLines={4}>{summary}</Body2>
      {!!wikipediaUrl && (
        <UnderlinedLink
          testID="MatchV2.about.wikipedia"
          accessibilityRole="link"
          onPress={openWikipedia}
        >
          {t( "Read-more-on-Wikipedia" )}
        </UnderlinedLink>
      )}
    </View>
  );
};

// MOB-2023
const aboutModule: MatchV2Module = {
  key: "about",
  isVisible: state => isIdentified( state ) && !state.isOffline,
  Component: About,
};

export default aboutModule;
