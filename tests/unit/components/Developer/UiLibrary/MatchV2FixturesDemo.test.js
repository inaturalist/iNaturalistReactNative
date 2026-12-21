import { render, screen, userEvent } from "@testing-library/react-native";
import MatchV2FixturesDemo from "components/Developer/UiLibrary/MatchV2FixturesDemo";
import UiLibraryItem from "components/Developer/UiLibraryItem";
import { NAMED_MATCH_V2_FIXTURES } from "components/Match/V2/fixtures";
import initI18next from "i18n/initI18next";
import React from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

jest.mock( "@react-navigation/native", ( ) => ( {
  ...jest.requireActual( "@react-navigation/native" ),
  useNavigation: ( ) => ( { setOptions: jest.fn( ) } ),
  useRoute: ( ) => ( {
    params: { title: "Match V2 Fixtures", component: "MatchV2FixturesDemo" },
  } ),
} ) );

const shownModules = ( ) => screen.queryAllByTestId( /^MatchV2\.module\./ )
  .map( element => element.props.testID.replace( "MatchV2.module.", "" ) );

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "MatchV2FixturesDemo", ( ) => {
  it( "opens from the UI library", ( ) => {
    render( <UiLibraryItem /> );
    expect( screen.getByTestId( "MatchV2.screen" ) ).toBeVisible( );
  } );

  it( "offers every named fixture and starts on the first", ( ) => {
    render( <MatchV2FixturesDemo /> );
    NAMED_MATCH_V2_FIXTURES.forEach( ( { name } ) => {
      expect( screen.getByRole( "button", { name } ) ).toBeVisible( );
    } );
    expect( screen.getByRole( "button", { name: NAMED_MATCH_V2_FIXTURES[0].name } ) )
      .toBeSelected( );
    expect( shownModules( ) ).toContain( "learnMore" );
  } );

  it( "shows the screen for the fixture picked", async ( ) => {
    const user = userEvent.setup( );
    render( <MatchV2FixturesDemo /> );

    await user.press( screen.getByRole( "button", { name: "No ID, loading" } ) );
    expect( screen.getByRole( "button", { name: "No ID, loading" } ) ).toBeSelected( );
    expect( shownModules( ) ).toContain( "iconicPicker" );
    expect( shownModules( ) ).not.toContain( "header" );

    await user.press( screen.getByRole( "button", { name: "Species, offline" } ) );
    expect( shownModules( ) ).toContain( "offlineBanner" );
    expect( shownModules( ) ).not.toContain( "about" );
  } );

  it( "lays the screen out without a status bar above it", ( ) => {
    render(
      <SafeAreaInsetsContext.Provider value={{
        top: 50, right: 0, bottom: 0, left: 0,
      }}
      >
        <MatchV2FixturesDemo />
      </SafeAreaInsetsContext.Provider>,
    );
    // The top buttons sit 15 below the status bar's height
    expect( screen.getByTestId( "MatchV2.back" ) ).toHaveStyle( { top: 15 } );
  } );

  it( "lets the footer be pressed without doing anything", async ( ) => {
    const user = userEvent.setup( );
    render( <MatchV2FixturesDemo /> );
    await user.press( screen.getByText( "SAVE" ) );
    await user.press( screen.getByText( "DISCARD" ) );
    expect( screen.getByTestId( "MatchV2.screen" ) ).toBeVisible( );
  } );
} );
