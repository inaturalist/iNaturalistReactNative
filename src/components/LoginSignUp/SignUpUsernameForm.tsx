import { useFocusEffect } from "@react-navigation/native";
import { INatApiError } from "api/error";
import { updateUsers } from "api/users";
import Button from "components/SharedComponents/Buttons/Button";
import { View } from "components/styledComponents";
import { RealmContext } from "providers/contexts";
import React, { useCallback, useState } from "react";
import { Keyboard } from "react-native";
import User from "realmModels/User";
import { log } from "sharedHelpers/logger";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";
import useCurrentUser from "sharedHooks/useCurrentUser";
import useTranslation from "sharedHooks/useTranslation";
import useStore from "stores/useStore";

import { getJWT, saveUsername } from "./AuthenticationService";
import Error from "./Error";
import LoginSignUpInputField from "./LoginSignUpInputField";
import SignUpTermsAgreement from "./SignUpTermsAgreement";

const { useRealm } = RealmContext;

const logger = log.extend( "SignUpUsernameForm" );

const USERNAME_TAKEN_SERVER_ERROR = "has already been taken";

// The value at path inside value, if every step along the way is an object
const valueAt = ( value: unknown, path: string[] ): unknown => path.reduce<unknown>(
  ( current, key ) => (
    typeof current === "object" && current !== null
      ? Reflect.get( current, key )
      : undefined
  ),
  value,
);

// The server's first complaint about the username, if the update was
// rejected for one
const loginErrorFrom = ( error: unknown ): string | undefined => {
  const loginError = error instanceof INatApiError
    ? valueAt( error.json, ["errors", "0", "message", "errors", "login", "0"] )
    : undefined;
  return typeof loginError === "string"
    ? loginError
    : undefined;
};

interface Props {
  onLearnMore: ( ) => void;
  // Called once the terms agreement, and any new username, are saved
  onSaved: ( ) => void;
  // Prefixes the field's and button's testIDs
  testID: string;
}

// Finishing an account Apple or Google sign-in just created: keeping or
// changing its generated username, and agreeing to the terms. Where the user
// goes next is up to the screen hosting the form.
const SignUpUsernameForm = ( { onLearnMore, onSaved, testID }: Props ) => {
  const { t } = useTranslation( );
  const realm = useRealm( );
  const currentUser = useCurrentUser( );
  const setJustFinishedSignup = useStore( state => state.layout.setJustFinishedSignup );
  const userId = currentUser?.id;
  const [username, setUsername] = useState( currentUser?.login ?? "" );
  const [agreed, setAgreed] = useState( false );
  const [submitting, setSubmitting] = useState( false );
  const [error, setError] = useState<string | null>( null );
  const trimmedUsername = username.trim( );
  const canSubmit = !!userId && !!trimmedUsername && agreed && !submitting;

  useFocusEffect( useCallback( ( ) => ( ) => Keyboard.dismiss( ), [] ) );

  const save = async ( ) => {
    const renamed = trimmedUsername !== currentUser?.login;
    setError( null );
    setSubmitting( true );
    let savedLogin = trimmedUsername;
    try {
      const updatedUser = await updateUsers( {
        id: userId,
        user: {
          // Agreeing to the terms covers both consents
          pi_consent: true,
          data_transfer_consent: true,
          ...( renamed && { login: trimmedUsername } ),
        },
      }, { api_token: await getJWT( ) } );
      if ( typeof updatedUser?.login === "string" ) savedLogin = updatedUser.login;
    } catch ( updateError ) {
      const loginError = loginErrorFrom( updateError );
      if ( loginError === USERNAME_TAKEN_SERVER_ERROR ) {
        setError( t( "That-username-is-unavailable" ) );
      } else if ( loginError ) {
        setError( loginError.replace( /\s+/g, " " ).trim( ) );
      } else {
        logger.error( "Saving the username and terms agreement failed", updateError );
        setError( t( "Connection-problem-Please-try-again-later" ) );
      }
      setSubmitting( false );
      return;
    }
    if ( renamed ) {
      try {
        const localUser = User.currentUser( realm );
        if ( localUser ) {
          safeRealmWrite( realm, ( ) => {
            localUser.login = savedLogin;
          }, "saving the new username in SignUpUsernameForm" );
        }
      } catch ( realmWriteError ) {
        logger.error( "Saving the new username to Realm failed", realmWriteError );
      }
      try {
        await saveUsername( savedLogin );
      } catch ( saveUsernameError ) {
        logger.error( "Storing the new username failed", saveUsernameError );
      }
    }
    setSubmitting( false );
    setJustFinishedSignup( true );
    onSaved( );
  };

  return (
    <>
      <View className="-mx-2">
        <LoginSignUpInputField
          accessibilityLabel={t( "CHOOSE-A-USERNAME" )}
          autoComplete="username-new"
          editable={!submitting}
          headerText={t( "CHOOSE-A-USERNAME" )}
          onChangeText={( text: string ) => {
            setUsername( text );
            setError( null );
          }}
          onSubmitEditing={( ) => {
            if ( canSubmit ) save( );
          }}
          returnKeyType="go"
          testID={`${testID}.username`}
          textContentType="username"
          value={username}
        />
      </View>
      <SignUpTermsAgreement
        checked={agreed}
        disabled={submitting}
        onChange={setAgreed}
        onLearnMore={onLearnMore}
      />
      {error && <Error error={error} />}
      <Button
        className="mt-5"
        disabled={!canSubmit}
        level="focus"
        forceDark
        loading={submitting}
        onPress={save}
        testID={`${testID}.next`}
        text={t( "CREATE-AN-ACCOUNT" )}
      />
    </>
  );
};

export default SignUpUsernameForm;
