import { render, screen, userEvent } from "@testing-library/react-native";
import OtherMatchesRow from "components/Match/V2/modules/OtherMatchesRow";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = id => ( {
  combined_score: 5,
  taxon: {
    id,
    name: `Taxon ${id}`,
    rank_level: 10,
    iconic_taxon_name: "Plantae",
    representative_photo: { url: `https://example.com/photos/${id}/square.jpg` },
  },
} );

const FOUR_MATCHES = [suggestion( 1 ), suggestion( 2 ), suggestion( 3 ), suggestion( 4 )];

const showRow = ( props = { } ) => {
  const onPress = jest.fn( );
  render(
    <OtherMatchesRow
      otherMatches={FOUR_MATCHES}
      showThumbnails
      isExpanded={false}
      onPress={onPress}
      {...props}
    />,
  );
  return onPress;
};

const thumbnails = ( ) => screen.queryAllByTestId( /^MatchV2\.otherMatchesRow\.thumbnail\./ );

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "OtherMatchesRow", ( ) => {
  it( "toggles the section when tapped", async ( ) => {
    const user = userEvent.setup( );
    const onPress = showRow( );
    await user.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    expect( onPress ).toHaveBeenCalledTimes( 1 );
  } );

  it( "tells screen readers whether the section is open", ( ) => {
    showRow( { isExpanded: true } );
    expect( screen.getByTestId( "MatchV2.otherMatchesRow" ) ).toBeExpanded( );
  } );

  it( "shows thumbnails of the best three matches only", ( ) => {
    showRow( );
    expect( thumbnails( ).map( el => el.props.testID ) ).toEqual( [
      "MatchV2.otherMatchesRow.thumbnail.1",
      "MatchV2.otherMatchesRow.thumbnail.2",
      "MatchV2.otherMatchesRow.thumbnail.3",
    ] );
  } );

  it( "shows no thumbnails offline", ( ) => {
    showRow( { showThumbnails: false } );
    expect( thumbnails( ) ).toHaveLength( 0 );
  } );
} );
