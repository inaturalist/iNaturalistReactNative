import {
  act, render, screen, userEvent,
} from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import otherMatchesModule from "components/Match/V2/modules/OtherMatches";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const { Component: OtherMatches } = otherMatchesModule;

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: {
    id,
    name: `Taxon ${id}`,
    rank_level: rankLevel,
    representative_photo: { url: `https://example.com/photos/${id}/square.jpg` },
  },
} );

const SPECIES = suggestion( 1, 10, 80 );
const GENUS = suggestion( 2, 20, 60 );
const OTHER_SPECIES = suggestion( 3, 10, 10 );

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
  otherMatches: [OTHER_SPECIES],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverFailed: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

const actions = {
  chooseAlternative: jest.fn( ),
  openTaxonSearch: jest.fn( ),
  requestIdTips: jest.fn( ),
};

const moduleWith = ( state, data = NO_MATCH_V2_DATA ) => (
  <MatchV2Provider
    state={state}
    data={data}
    observation={observation}
    actions={actions}
  >
    <OtherMatches />
  </MatchV2Provider>
);

const chooseOwnId = ( ) => screen.queryByTestId( "MatchV2.chooseOwnId" );
const card = id => screen.queryByTestId( `MatchV2.alternative.${id}` );

beforeAll( async ( ) => {
  await initI18next( );
} );

beforeEach( ( ) => {
  actions.chooseAlternative.mockClear( );
  actions.openTaxonSearch.mockClear( );
  actions.requestIdTips.mockClear( );
} );

describe( "Other possible matches", ( ) => {
  it( "starts closed for a species match", ( ) => {
    render( moduleWith( stateWith( { match: SPECIES } ) ) );
    expect( card( OTHER_SPECIES.taxon.id ) ).toBeNull( );
  } );

  it( "starts open for a higher-rank match", ( ) => {
    render( moduleWith( stateWith( { match: GENUS } ) ) );
    expect( card( OTHER_SPECIES.taxon.id ) ).toBeVisible( );
  } );

  it( "starts closed when the person chose the ID", ( ) => {
    render( moduleWith( stateWith( {
      match: GENUS,
      userSelectedTaxon: { id: 5, name: "Chosen", rank_level: 10 },
    } ) ) );
    expect( card( GENUS.taxon.id ) ).toBeNull( );
  } );

  it( "opens and closes from its row", async ( ) => {
    const user = userEvent.setup( );
    render( moduleWith( stateWith( { match: SPECIES } ) ) );
    await user.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    expect( card( OTHER_SPECIES.taxon.id ) ).toBeVisible( );
    await user.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    expect( card( OTHER_SPECIES.taxon.id ) ).toBeNull( );
  } );

  it( "asks for ID tips for the cards on screen and the next one", ( ) => {
    const otherMatches = [11, 12, 13, 14, 15].map( id => suggestion( id, 10, 10 ) );
    render( moduleWith( stateWith( { match: GENUS, otherMatches } ) ) );
    expect( actions.requestIdTips ).not.toHaveBeenCalled( );
    const seeCards = indexes => act( ( ) => screen.getByTestId( "MatchV2.otherMatchesList" )
      .props.onViewableItemsChanged( {
        viewableItems: indexes.map( index => ( { index, item: otherMatches[index] } ) ),
        changed: [],
      } ) );
    seeCards( [0, 1] );
    expect( actions.requestIdTips ).toHaveBeenLastCalledWith( [11, 12, 13] );
    seeCards( [3, 4] );
    expect( actions.requestIdTips ).toHaveBeenLastCalledWith( [14, 15] );
  } );

  it( "shows the tips that have loaded", ( ) => {
    const idTips = {
      [OTHER_SPECIES.taxon.id]: { status: "success", data: { text: "Check the hindwing." } },
    };
    render( moduleWith( stateWith( { match: GENUS } ), { ...NO_MATCH_V2_DATA, idTips } ) );
    expect( screen.getByText( "Check the hindwing." ) ).toBeVisible( );
  } );

  it( "offers CHOOSE YOUR OWN ID only while it's open", async ( ) => {
    const user = userEvent.setup( );
    render( moduleWith( stateWith( { match: SPECIES } ) ) );
    expect( chooseOwnId( ) ).toBeNull( );
    await user.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    await user.press( screen.getByText( "CHOOSE YOUR OWN ID" ) );
    expect( actions.openTaxonSearch ).toHaveBeenCalledTimes( 1 );
  } );

  it( "leaves the button to its own module once the person chose the ID", async ( ) => {
    const user = userEvent.setup( );
    render( moduleWith( stateWith( {
      match: GENUS,
      userSelectedTaxon: { id: 5, name: "Chosen", rank_level: 10 },
    } ) ) );
    await user.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    expect( card( GENUS.taxon.id ) ).toBeVisible( );
    expect( chooseOwnId( ) ).toBeNull( );
  } );

  it( "closes when the person picks the AI's own match in search", ( ) => {
    const { rerender } = render( moduleWith( stateWith( { match: GENUS } ) ) );
    expect( card( OTHER_SPECIES.taxon.id ) ).toBeVisible( );
    rerender( moduleWith( stateWith( { match: GENUS, userSelectedTaxon: GENUS.taxon } ) ) );
    expect( card( OTHER_SPECIES.taxon.id ) ).toBeNull( );
  } );

  it( "makes a tapped card the match", async ( ) => {
    const user = userEvent.setup( );
    render( moduleWith( stateWith( { match: GENUS } ) ) );
    await user.press( card( OTHER_SPECIES.taxon.id ) );
    expect( actions.chooseAlternative ).toHaveBeenCalledWith( OTHER_SPECIES.taxon.id );
  } );

  it( "starts over for the new match after one is chosen", async ( ) => {
    const user = userEvent.setup( );
    const { rerender } = render( moduleWith( stateWith( {
      match: SPECIES,
      otherMatches: [GENUS, OTHER_SPECIES],
    } ) ) );
    // Opened by hand, then a species is chosen: closed again, as for any
    // species match
    await user.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    rerender( moduleWith( stateWith( {
      match: OTHER_SPECIES,
      otherMatches: [SPECIES, GENUS],
    } ) ) );
    expect( card( GENUS.taxon.id ) ).toBeNull( );
    // A genus is chosen: open, as for any higher-rank match
    rerender( moduleWith( stateWith( {
      match: GENUS,
      otherMatches: [SPECIES, OTHER_SPECIES],
    } ) ) );
    expect( card( SPECIES.taxon.id ) ).toBeVisible( );
  } );

  it( "shows no photos or thumbnails offline", ( ) => {
    render( moduleWith( stateWith( { match: GENUS, isOffline: true } ) ) );
    expect( card( OTHER_SPECIES.taxon.id ) ).toBeVisible( );
    expect( screen.queryByTestId( `MatchV2.alternative.${OTHER_SPECIES.taxon.id}.photo` ) )
      .toBeNull( );
    expect( screen.queryAllByTestId( /^MatchV2\.otherMatchesRow\.thumbnail\./ ) ).toHaveLength( 0 );
  } );
} );
