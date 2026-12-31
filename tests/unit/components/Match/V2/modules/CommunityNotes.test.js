import { render, screen } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import communityNotesModule, { noteCardWidth } from "components/Match/V2/modules/CommunityNotes";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const observation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};

const stateWith = overrides => deriveMatchState( {
  observation,
  otherMatches: [],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverFailed: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

const SPECIES = stateWith( { match: suggestion( 1, 10, 95 ) } );

const note = ( id, body, user = { id, login: `user${id}`, icon_url: null } ) => ( {
  id,
  identification: { body, user },
} );

const showModule = exemplarIdentifications => {
  const { Component } = communityNotesModule;
  render(
    <MatchV2Provider
      state={SPECIES}
      data={{ ...NO_MATCH_V2_DATA, exemplarIdentifications }}
      observation={observation}
      actions={{}}
    >
      <Component />
    </MatchV2Provider>,
  );
};

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "Community notes", ( ) => {
  describe( "isVisible", ( ) => {
    it( "shows for a species online", ( ) => {
      expect( communityNotesModule.isVisible( SPECIES ) ).toBe( true );
    } );

    it( "hides offline", ( ) => {
      const state = stateWith( { match: suggestion( 1, 10, 95 ), isOffline: true } );
      expect( communityNotesModule.isVisible( state ) ).toBe( false );
    } );

    it( "hides for a higher rank, no ID and the person's own pick", ( ) => {
      [
        stateWith( { match: suggestion( 2, 20, 95 ) } ),
        stateWith( { } ),
        stateWith( { userSelectedTaxon: { id: 5, name: "Taxon 5", rank_level: 10 } } ),
      ].forEach( state => {
        expect( state.kind ).not.toBe( "species" );
        expect( communityNotesModule.isVisible( state ) ).toBe( false );
      } );
    } );
  } );

  it( "shows each note with who wrote it", ( ) => {
    showModule( {
      status: "success",
      data: [
        note( 1, "Look for the broad sessile leaves." ),
        note( 2, "Hairy along the margins.", {
          id: 9,
          login: "abhasm",
          icon_url: "https://example.com/abhasm.jpg",
        } ),
      ],
    } );
    expect( screen.getByText( "Community Notes" ) ).toBeVisible( );
    expect( screen.getByText( "Look for the broad sessile leaves." ) ).toBeVisible( );
    expect( screen.getByText( "@user1" ) ).toBeVisible( );
    expect( screen.getByText( "Hairy along the margins." ) ).toBeVisible( );
    expect( screen.getByText( "@abhasm" ) ).toBeVisible( );
    expect( screen.getAllByTestId( "UserIcon.photo" ) ).toHaveLength( 1 );
  } );

  it( "leaves out notes with nothing to read", ( ) => {
    showModule( {
      status: "success",
      data: [note( 1, "  " ), note( 2, null ), note( 3, "Check the hindwing." )],
    } );
    expect( screen.getAllByTestId( /^MatchV2\.communityNotes\.note\./ ) ).toHaveLength( 1 );
  } );

  it.each( [
    ["while notes load", { status: "loading" }],
    ["when notes fail to load", { status: "error" }],
    ["when nobody has written a note", { status: "success", data: [] }],
    ["when no note has anything to read", { status: "success", data: [note( 1, "" )] }],
  ] )( "shows nothing %s", ( _name, exemplarIdentifications ) => {
    showModule( exemplarIdentifications );
    expect( screen.queryByTestId( "MatchV2.module.communityNotes" ) ).toBeNull( );
    expect( screen.queryByText( "Community Notes" ) ).toBeNull( );
  } );

  describe( "noteCardWidth", ( ) => {
    it( "is the design's width where there's room", ( ) => {
      expect( noteCardWidth( 402 ) ).toBe( 290 );
      expect( noteCardWidth( 1024 ) ).toBe( 290 );
    } );

    it( "shrinks on a narrow screen so the next card still shows", ( ) => {
      const width = noteCardWidth( 320 );
      // Left padding, the card and the gap leave room for part of the next
      expect( 15 + width + 10 ).toBeLessThan( 320 );
    } );
  } );
} );
