import { logEvent } from "@react-native-firebase/analytics";
import { useNavigation, useRoute } from "@react-navigation/native";
import { screen, userEvent } from "@testing-library/react-native";
import {
  authenticateUser,
  registerUser,
} from "components/LoginSignUp/AuthenticationService";
import SignUpConfirmationForm from "components/LoginSignUp/SignUpConfirmationForm";
import i18next from "i18next";
import React from "react";
import { renderComponent } from "tests/helpers/render";

jest.mock( "components/LoginSignUp/AuthenticationService", ( ) => ( {
  ...jest.requireActual( "components/LoginSignUp/AuthenticationService" ),
  authenticateUser: jest.fn( ),
  registerUser: jest.fn( ),
} ) );

jest.mock( "@react-navigation/native", ( ) => ( {
  ...jest.requireActual( "@react-navigation/native" ),
  useNavigation: jest.fn( ),
  useRoute: jest.fn( ),
} ) );

const actor = userEvent.setup( );

const signUpEvents = ( ) => logEvent.mock.calls
  .filter( ( [, eventName] ) => eventName === "sign_up" );

const submitForm = async ( ) => {
  renderComponent( <SignUpConfirmationForm /> );
  await actor.type( screen.getByTestId( "Signup.username" ), "new_naturalist" );
  await actor.type( screen.getByTestId( "Signup.password" ), "a-good-password" );
  await actor.press( screen.getByLabelText( i18next.t( "I-agree-to-the-Terms-of-Use" ) ) );
  await actor.press( screen.getByTestId( "SignUpConfirmationForm.signupButton" ) );
};

describe( "SignUpConfirmationForm", ( ) => {
  beforeEach( ( ) => {
    logEvent.mockClear( );
    authenticateUser.mockReset( );
    registerUser.mockReset( );
    useRoute.mockReturnValue( { params: { user: { email: "new@example.com" } } } );
    useNavigation.mockReturnValue( {
      addListener: jest.fn( ( ) => jest.fn( ) ),
      navigate: jest.fn( ),
    } );
  } );

  it(
    "shows a connection error and logs no sign-up when creation fails without a server message",
    async ( ) => {
      registerUser.mockResolvedValueOnce( undefined );
      await submitForm( );
      expect(
        await screen.findByText( i18next.t( "Connection-problem-Please-try-again-later" ) ),
      ).toBeVisible( );
      expect( signUpEvents( ) ).toEqual( [] );
      expect( authenticateUser ).not.toHaveBeenCalled( );
    },
  );
} );
