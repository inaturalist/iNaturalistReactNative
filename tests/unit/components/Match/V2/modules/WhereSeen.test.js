import { screen, userEvent, within } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import whereSeen from "components/Match/V2/modules/WhereSeen";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import { TILE_URL } from "components/SharedComponents/Map/helpers/mapHelpers";
import initI18next from "i18n/initI18next";
import React from "react";
import { renderComponent } from "tests/helpers/render";

const suggestion = ( id, rank, rankLevel ) => ( {
  combined_score: 90,
  taxon: {
    id,
    name: `Taxon ${id}`,
    rank,
    rank_level: rankLevel,
  },
} );

const SPECIES = suggestion( 1, "species", 10 );
const GENUS = suggestion( 2, "genus", 20 );

const LOCATION = { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" };

const observationWith = overrides => ( {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: LOCATION,
  observedOn: "2026-11-25",
  captive: false,
  ...overrides,
} );

const stateWith = ( overrides, observation = observationWith( ) ) => deriveMatchState( {
  observation,
  otherMatches: [],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverUnreachable: false,
  isRetrying: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

// The full-screen map's header needs a navigation container
const showModule = ( {
  stateOverrides = { match: SPECIES },
  observation = observationWith( ),
} = {} ) => renderComponent(
  <MatchV2Provider
    state={stateWith( stateOverrides, observation )}
    data={NO_MATCH_V2_DATA}
    observation={observation}
    actions={{}}
  >
    <whereSeen.Component />
  </MatchV2Provider>,
);

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "WhereSeen", ( ) => {
  it( "shows the heading and a map of the taxon's verifiable observations", ( ) => {
    showModule( );
    expect( screen.getByText( "Where & when it’s seen" ) ).toBeVisible( );
    const { urlTemplate } = screen.getByTestId( "Map.UrlTile" ).props;
    expect( urlTemplate ).toMatch( new RegExp( `^${TILE_URL}/grid/` ) );
    expect( urlTemplate ).toContain( `taxon_id=${SPECIES.taxon.id}` );
    expect( urlTemplate ).toContain( "verifiable=true" );
  } );

  it( "shows a group's observations for a higher-rank match", ( ) => {
    showModule( { stateOverrides: { match: GENUS } } );
    expect( screen.getByTestId( "Map.UrlTile" ).props.urlTemplate )
      .toContain( `taxon_id=${GENUS.taxon.id}` );
  } );

  it( "pins the observation on a static map", ( ) => {
    showModule( );
    const map = screen.getByTestId( "Map.MapView" );
    expect( map ).toHaveProp( "scrollEnabled", false );
    expect( map ).toHaveProp( "zoomEnabled", false );
    expect( map ).toHaveProp( "zoomTapEnabled", false );
    expect( map ).toHaveProp( "region", expect.objectContaining( {
      latitude: LOCATION.latitude,
      longitude: LOCATION.longitude,
    } ) );
    expect( within( map ).getByTestId( "Map.LocationIndicator" ) ).toBeOnTheScreen( );
  } );

  it( "opens the full-screen map from a tap on the map", async ( ) => {
    showModule( );
    expect( screen.getByText( "Expand map" ) ).toBeVisible( );
    // DetailsMap's floating buttons only exist on the full-screen map
    expect( screen.queryByLabelText( "Share map" ) ).not.toBeOnTheScreen( );
    // The pill is visual only; the map itself opens the modal
    await userEvent.setup( ).press( screen.getByTestId( "Map.MapView" ) );
    // On the screen rather than visible: the modal is still fading in
    expect( await screen.findByLabelText( "Share map" ) ).toBeOnTheScreen( );
  } );

  it( "offline, shows the map without the heading", ( ) => {
    showModule( { stateOverrides: { match: SPECIES, isOffline: true } } );
    expect( screen.getByTestId( "MapSection" ) ).toBeVisible( );
    expect( screen.queryByText( "Where & when it’s seen" ) ).not.toBeOnTheScreen( );
  } );

  it( "shows nothing without a location", ( ) => {
    showModule( { observation: observationWith( { location: null } ) } );
    expect( screen.queryByTestId( "MatchV2.module.whereSeen" ) ).not.toBeOnTheScreen( );
  } );

  it.each( [
    ["species", true, { match: SPECIES }],
    ["higher rank", true, { match: GENUS }],
    ["no ID", false, { }],
    ["the person's own ID", false, { match: SPECIES, userSelectedTaxon: SPECIES.taxon }],
    ["offline", true, { match: SPECIES, isOffline: true }],
  ] )( "for %s, visible is %s", ( _label, visible, overrides ) => {
    expect( whereSeen.isVisible( stateWith( overrides ) ) ).toBe( visible );
  } );
} );
