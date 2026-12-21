import {
  faveObservation,
  unfaveObservation,
} from "api/observations";
import classNames from "classnames";
import {
  ActivityIndicator,
  INatIconButton,
} from "components/SharedComponents";
import React, { useCallback, useMemo, useState } from "react";
import { Alert } from "react-native";
import type { UserPojo } from "realmModels/User";
import {
  useAuthenticatedMutation,
  useTranslation,
} from "sharedHooks";
import colors from "styles/tailwindColors";

interface Props {
  observation: {
    uuid: string;
    // Realm schema has vote_scope "string?"; faves are votes without a scope
    votes?: {
      user_id: number;
      vote_scope?: string | null;
    }[];
  };
  currentUser?: UserPojo | null;
  afterToggleFave: ( faved: boolean ) => void;
  top?: boolean;
}

interface FaveParams {
  uuid: string;
}

interface FaveError {
  json?: {
    errors: { message: string }[];
  };
  status?: number;
}

const FaveButton = ( {
  observation,
  currentUser,
  afterToggleFave = ( ) => undefined,
  top = false,
}: Props ) => {
  const { t } = useTranslation( );
  const uuid = observation?.uuid;
  const [loading, setLoading] = useState( false );

  const observationFaved = useMemo( ( ) => {
    if ( !observation ) return null;
    const faves = observation.votes?.filter( vote => vote?.vote_scope === null ) || [];

    if ( currentUser && faves.length > 0 ) {
      const viewerFaved = faves.find( fave => fave.user_id === currentUser.id );
      return !!viewerFaved;
    }
    return null;
  }, [
    currentUser,
    observation,
  ] );

  const [isFaved, setIsFaved] = useState( observationFaved || false );

  const showErrorAlert = ( error: FaveError ) => {
    let msg = error?.json?.errors.map( err => err.message ).join( "; " );
    if ( error.status === 401 ) {
      msg = t( "You-need-log-in-to-do-that" );
    }
    Alert.alert(
      t( "Error-title" ),
      msg,
      [{ text: t( "OK" ) }],
      { cancelable: true },
    );
  };

  const { mutate: createUnfaveMutate } = useAuthenticatedMutation(
    ( faveOrUnfaveParams: FaveParams, optsWithAuth ) => unfaveObservation(
      faveOrUnfaveParams,
      optsWithAuth,
    ),
    {
      onSuccess: ( ) => {
        afterToggleFave( false );
        setLoading( false );
      },
      onError: error => {
        showErrorAlert( error );
        setIsFaved( true );
        setLoading( false );
      },
    },
  );

  const { mutate: createFaveMutate } = useAuthenticatedMutation(
    ( faveOrUnfaveParams: FaveParams, optsWithAuth ) => faveObservation(
      faveOrUnfaveParams,
      optsWithAuth,
    ),
    {
      onSuccess: ( ) => {
        afterToggleFave( true );
        setLoading( false );
      },
      onError: error => {
        showErrorAlert( error );
        setIsFaved( false );
        setLoading( false );
      },
    },
  );

  const toggleFave = useCallback( ( ) => {
    if ( !currentUser ) return;
    setLoading( true );
    if ( isFaved ) {
      setIsFaved( false );
      createUnfaveMutate( { uuid } );
    } else {
      setIsFaved( true );
      createFaveMutate( { uuid } );
    }
  }, [
    currentUser,
    createFaveMutate,
    createUnfaveMutate,
    isFaved,
    uuid,
  ] );

  if ( !observation ) {
    return null;
  }

  if ( loading ) {
    return (
      <ActivityIndicator
        className={classNames( "absolute bottom-5 right-5", {
          "top-0": top,
        } )}
        size={25}
      />
    );
  }

  return (
    <INatIconButton
      icon={isFaved
        ? "star"
        : "star-bold-outline"}
      size={25}
      onPress={toggleFave}
      color={colors.white}
      className={classNames( "absolute bottom-3 right-3", {
        "top-0": top,
      } )}
      accessibilityLabel={isFaved
        ? t( "Remove-favorite" )
        : t( "Add-favorite" )}
    />
  );
};

export default FaveButton;
