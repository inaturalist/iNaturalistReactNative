import { screen, userEvent } from "@testing-library/react-native";
import SaveDiscardButtons from "components/Match/SaveDiscardButtons";
import React from "react";
import * as useCurrentUser from "sharedHooks/useCurrentUser";
import factory from "tests/factory";
import { renderComponent } from "tests/helpers/render";

jest.mock( "sharedHooks/useCurrentUser", ( ) => ( {
  __esModule: true,
  default: jest.fn( ( ) => null ),
} ) );

const actor = userEvent.setup( );

describe( "SaveDiscardButtons", ( ) => {
  describe.each( [
    { userState: "logged in", user: factory( "LocalUser" ), saveLabel: "SHARE" },
    { userState: "logged out", user: null, saveLabel: "SAVE" },
  ] )( "when $userState", ( { user, saveLabel } ) => {
    beforeEach( ( ) => {
      jest.spyOn( useCurrentUser, "default" ).mockReturnValue( user );
    } );

    it( `saves with ${saveLabel}`, async ( ) => {
      const handlePress = jest.fn( );
      renderComponent( <SaveDiscardButtons handlePress={handlePress} /> );

      const saveButton = screen.getByText( saveLabel );
      expect( saveButton ).toBeVisible( );
      await actor.press( saveButton );

      expect( handlePress ).toHaveBeenCalledWith( "save" );
    } );

    it( "discards with CANCEL", async ( ) => {
      const handlePress = jest.fn( );
      renderComponent( <SaveDiscardButtons handlePress={handlePress} /> );

      const discardButton = screen.getByText( "CANCEL" );
      expect( discardButton ).toBeVisible( );
      await actor.press( discardButton );

      expect( handlePress ).toHaveBeenCalledWith( "discard" );
    } );
  } );
} );
