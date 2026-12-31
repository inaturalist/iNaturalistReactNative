import { render, screen, userEvent } from "@testing-library/react-native";
import OtherMatchCard, {
  getOtherMatchPhotoUrl,
} from "components/Match/V2/modules/OtherMatchCard";
import initI18next from "i18n/initI18next";
import React from "react";

const SUGGESTION = {
  combined_score: 0.6,
  taxon: {
    id: 21,
    name: "Maianthemum racemosum",
    preferred_common_name: "Solomon's Plume",
    rank: "species",
    rank_level: 10,
    iconic_taxon_name: "Plantae",
    representative_photo: { url: "https://example.com/photos/21/square.jpg" },
  },
};

const showCard = ( props = { } ) => {
  const onPress = jest.fn( );
  render(
    <OtherMatchCard
      suggestion={SUGGESTION}
      showPhoto
      onPress={onPress}
      {...props}
    />,
  );
  return onPress;
};

const skeleton = ( ) => screen.queryByTestId( "MatchV2.idTipSkeleton" );

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "OtherMatchCard", ( ) => {
  it( "makes its suggestion the match when tapped", async ( ) => {
    const user = userEvent.setup( );
    const onPress = showCard( );
    await user.press( screen.getByTestId( "MatchV2.alternative.21" ) );
    expect( onPress ).toHaveBeenCalledTimes( 1 );
  } );

  it( "shows an ID tip and who wrote it, and reads them out", ( ) => {
    showCard( {
      idTip: {
        status: "success",
        data: { text: "Look for the feathery plume.", login: "abhasm" },
      },
    } );
    expect( skeleton( ) ).toBeNull( );
    expect( screen.getByText( "Look for the feathery plume." ) ).toBeVisible( );
    expect( screen.getByText( "@abhasm" ) ).toBeVisible( );
    expect( screen.getByRole( "button", { name: /Look for the feathery plume\., @abhasm$/ } ) )
      .toBeVisible( );
  } );

  it.each( ["idle", "loading"] )( "holds the tip's place while it's %s", status => {
    showCard( { idTip: { status } } );
    expect( skeleton( ) ).toBeVisible( );
  } );

  it.each( [
    ["there's no tip", { status: "success", data: null }],
    ["the tip failed", { status: "error" }],
    ["the match can't have a tip", undefined],
  ] )( "shows only the name and confidence when %s", ( _reason, idTip ) => {
    showCard( { idTip } );
    expect( screen.getByText( "Solomon's Plume" ) ).toBeVisible( );
    expect( skeleton( ) ).toBeNull( );
  } );

  it( "shows no photo offline", ( ) => {
    showCard( { showPhoto: false } );
    expect( screen.getByText( "Solomon's Plume" ) ).toBeVisible( );
    expect( screen.queryByTestId( "MatchV2.alternative.21.photo" ) ).toBeNull( );
  } );

  it( "shows the group's icon online when the suggestion has no photo", ( ) => {
    showCard( {
      suggestion: {
        ...SUGGESTION,
        taxon: { ...SUGGESTION.taxon, representative_photo: undefined },
      },
    } );
    expect( screen.getByTestId( "IconicTaxonName.iconicTaxonIcon" ) ).toBeVisible( );
  } );

  describe( "getOtherMatchPhotoUrl", ( ) => {
    const representative = { url: "https://example.com/representative.jpg" };
    const remoteDefault = { url: "https://example.com/default.jpg" };
    const localDefault = { url: "https://example.com/local.jpg" };

    it( "prefers the photo the AI scored against", ( ) => {
      expect( getOtherMatchPhotoUrl( {
        representative_photo: representative,
        default_photo: remoteDefault,
        defaultPhoto: localDefault,
      } ) ).toBe( representative.url );
    } );

    it( "falls back to the taxon's default photo", ( ) => {
      expect( getOtherMatchPhotoUrl( {
        default_photo: remoteDefault,
        defaultPhoto: localDefault,
      } ) ).toBe( remoteDefault.url );
    } );

    it( "falls back to the photo of a taxon stored on the device", ( ) => {
      expect( getOtherMatchPhotoUrl( { defaultPhoto: localDefault } ) ).toBe( localDefault.url );
    } );
  } );
} );
