import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import yourObservationModule from "components/Match/V2/modules/YourObservation";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const completeObservation = {
  uuid: "obs-1",
  photos: [{ uri: "https://example.com/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25T10:00",
  captive: false,
};

const { Component: YourObservation } = yourObservationModule;

const showYourObservation = ( {
  observation = completeObservation,
  isFetchingLocation = false,
} = {} ) => {
  const actions = {
    addLocation: jest.fn( ),
    openLocationPicker: jest.fn( ),
    openDatePicker: jest.fn( ),
    setCaptive: jest.fn( ),
  };
  render(
    <MatchV2Provider
      state={deriveMatchState( {
        observation,
        otherMatches: [],
        isLoading: false,
        isOffline: false,
        usingOfflineSuggestions: false,
        serverUnreachable: false,
        isRetrying: false,
        isFetchingLocation,
        startedWithMissingData: false,
      } )}
      data={NO_MATCH_V2_DATA}
      observation={observation}
      actions={actions}
    >
      <YourObservation />
    </MatchV2Provider>,
  );
  return actions;
};

const withoutLocation = { ...completeObservation, location: null };

describe( "YourObservation", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( );
  } );

  describe( "location row", ( ) => {
    it.each( [
      ["missing", { observation: withoutLocation }],
      ["still loading", { observation: withoutLocation, isFetchingLocation: true }],
    ] )( "adds a location when it's %s", async ( _description, options ) => {
      const actions = showYourObservation( options );
      await userEvent.press( screen.getByTestId( "MatchV2.addLocation" ) );
      expect( actions.addLocation ).toHaveBeenCalledTimes( 1 );
      expect( actions.openLocationPicker ).not.toHaveBeenCalled( );
    } );

    it( "opens the location picker when there's a location", async ( ) => {
      const actions = showYourObservation( );
      await userEvent.press( screen.getByTestId( "MatchV2.addLocation" ) );
      expect( actions.openLocationPicker ).toHaveBeenCalledTimes( 1 );
      expect( actions.addLocation ).not.toHaveBeenCalled( );
    } );

    it( "shows a spinner only while the location loads", ( ) => {
      showYourObservation( { observation: withoutLocation, isFetchingLocation: true } );
      expect( screen.getByTestId( "MatchV2.yourObservation.fetchingLocation" ) ).toBeVisible( );
      screen.unmount( );

      showYourObservation( { observation: withoutLocation } );
      expect( screen.queryByTestId( "MatchV2.yourObservation.fetchingLocation" ) ).toBeNull( );
    } );
  } );

  it.each( [
    ["has a date", completeObservation],
    ["has no date", { ...completeObservation, observedOn: null }],
  ] )( "opens the date picker when the observation %s", async ( _description, observation ) => {
    const actions = showYourObservation( { observation } );
    await userEvent.press( screen.getByTestId( "MatchV2.yourObservation.date" ) );
    expect( actions.openDatePicker ).toHaveBeenCalledTimes( 1 );
  } );

  it( "saves the wild status picked in the toggle", async ( ) => {
    const actions = showYourObservation( );
    await userEvent.press( screen.getByTestId( "MatchV2.wildStatus.captive" ) );
    expect( actions.setCaptive ).toHaveBeenCalledWith( true );
  } );

  describe( "screen readers", ( ) => {
    // The check and warning icons aren't read out, so the label has to say it
    it.each( [
      ["there", completeObservation, "Photo or sound added"],
      ["missing", { ...completeObservation, photos: [], mediaCount: 0 }, "Photo or sound missing"],
    ] )( "hear whether a photo or sound is %s", ( _description, observation, label ) => {
      showYourObservation( { observation } );
      expect( screen.getByTestId( "MatchV2.yourObservation.media" ) )
        .toHaveAccessibleName( label );
    } );

    it.each( [
      ["adds", withoutLocation, "Adds a location to this observation."],
      ["changes", completeObservation, "Changes this observation's location."],
    ] )( "hear that the location row %s the location", ( _description, observation, hint ) => {
      showYourObservation( { observation } );
      expect( screen.getByTestId( "MatchV2.addLocation" ) )
        .toHaveProp( "accessibilityHint", hint );
    } );
  } );
} );
