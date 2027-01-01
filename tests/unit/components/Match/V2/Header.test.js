import { render, screen, userEvent } from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import MatchV2Screen from "components/Match/V2/MatchV2Screen";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const suggestion = ( id, rankLevel, score ) => ( {
  combined_score: score,
  taxon: { id, name: `Taxon ${id}`, rank_level: rankLevel },
} );

const SPECIES = suggestion( 1, 10, 95 );
const GENUS = suggestion( 2, 20, 85 );
const HUMAN = suggestion( 43584, 10, 90 );
const PLANT_SPECIES = {
  ...SPECIES,
  taxon: { ...SPECIES.taxon, iconic_taxon_name: "Plantae" },
};

const completeObservation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};
const noLocation = { ...completeObservation, location: null };

const stateWith = ( { observation = completeObservation, ...overrides } ) => deriveMatchState( {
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

const makeActions = ( ) => ( {
  save: jest.fn( ),
  discard: jest.fn( ),
  openTaxonSearch: jest.fn( ),
} );

const mountInProvider = ( state, children, actions = makeActions( ), data = NO_MATCH_V2_DATA ) => {
  render(
    <MatchV2Provider
      state={state}
      data={data}
      observation={completeObservation}
      actions={actions}
    >
      {children}
    </MatchV2Provider>,
  );
  return actions;
};

const showScreen = ( state, actions, data ) => mountInProvider(
  state,
  <MatchV2Screen />,
  actions,
  data,
);

const missingDataChip = ( ) => screen.queryByTestId( "MatchV2.missingDataChip" );
const iconicTaxonChip = ( ) => screen.queryByTestId( "MatchV2.iconicTaxonChip" );

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "Match V2 header", ( ) => {
  it.each( [
    ["a species match", { match: SPECIES }],
    ["a higher-rank match", { match: GENUS }],
  ] )( "shows the taxon and its match %% for %s, with no Edit", ( _description, overrides ) => {
    showScreen( stateWith( overrides ) );
    expect( screen.getByTestId( `MatchV2.taxon.${overrides.match.taxon.id}` ) ).toBeVisible( );
    expect( screen.getByTestId( "MatchV2.confidence" ) ).toBeVisible( );
    expect( screen.queryByTestId( "MatchV2.editId" ) ).toBeNull( );
  } );

  it( "shows Edit instead of a match % for the person's own ID, opening search", async ( ) => {
    const user = userEvent.setup( );
    const actions = showScreen( stateWith( { match: SPECIES, userSelectedTaxon: GENUS.taxon } ) );
    expect( screen.getByTestId( `MatchV2.taxon.${GENUS.taxon.id}` ) ).toBeVisible( );
    expect( screen.queryByTestId( "MatchV2.confidence" ) ).toBeNull( );
    await user.press( screen.getByTestId( "MatchV2.editId" ) );
    expect( actions.openTaxonSearch ).toHaveBeenCalled( );
  } );
} );

describe( "Match V2 header: Missing data chip", ( ) => {
  it( "isn't shown when nothing is missing", ( ) => {
    showScreen( stateWith( { match: SPECIES } ) );
    expect( screen.getByTestId( "MatchV2.module.header" ) ).toBeVisible( );
    expect( missingDataChip( ) ).toBeNull( );
  } );

  it.each( [
    ["photo or sound", { ...completeObservation, photos: [], mediaCount: 0 }],
    ["location", noLocation],
    ["date", { ...completeObservation, observedOn: null }],
  ] )( "is shown when the %s is missing", ( _field, observation ) => {
    showScreen( stateWith( { observation, match: SPECIES } ) );
    expect( missingDataChip( ) ).toBeVisible( );
  } );

  it.each( [
    ["a higher-rank match", { match: GENUS }],
    ["the person's own ID", { userSelectedTaxon: SPECIES.taxon }],
    ["a human match", { match: HUMAN }],
    ["offline suggestions", { match: SPECIES, isOffline: true, usingOfflineSuggestions: true }],
  ] )( "is shown for %s", ( _description, overrides ) => {
    showScreen( stateWith( { observation: noLocation, ...overrides } ) );
    expect( missingDataChip( ) ).toBeVisible( );
  } );

  it( "isn't shown while the location is still being fetched", ( ) => {
    showScreen( stateWith( {
      observation: noLocation,
      match: SPECIES,
      isFetchingLocation: true,
    } ) );
    expect( missingDataChip( ) ).toBeNull( );
  } );

  describe( "with no ID", ( ) => {
    it( "shows the header, above the no-ID tooltip, for the chip", ( ) => {
      showScreen( stateWith( { observation: noLocation } ) );
      const header = screen.getByTestId( "MatchV2.module.header" );
      expect( header ).toContainElement( missingDataChip( ) );
      const modules = screen.getAllByTestId( /^MatchV2\.module\./ )
        .map( element => element.props.testID );
      expect( modules.indexOf( "MatchV2.module.header" ) )
        .toBeLessThan( modules.indexOf( "MatchV2.module.noIdTooltip" ) );
    } );

    it( "has no header when nothing is missing", ( ) => {
      showScreen( stateWith( { } ) );
      expect( screen.queryByTestId( "MatchV2.module.header" ) ).toBeNull( );
    } );
  } );
} );

describe( "Match V2 header: group picked with no ID", ( ) => {
  const PLANTAE = {
    id: 47126,
    name: "Plantae",
    rank: "kingdom",
    rank_level: 70,
    preferred_common_name: "Plants",
    iconic_taxon_name: "Plantae",
    isIconic: true,
  };

  it( "names the group, with Edit opening search and no match %", async ( ) => {
    const user = userEvent.setup( );
    const actions = showScreen( stateWith( { selectedIconicTaxon: PLANTAE } ) );
    expect( screen.getByTestId( `MatchV2.taxon.${PLANTAE.id}` ) ).toBeVisible( );
    expect( screen.queryByTestId( "MatchV2.confidence" ) ).toBeNull( );
    await user.press( screen.getByTestId( "MatchV2.editId" ) );
    expect( actions.openTaxonSearch ).toHaveBeenCalled( );
  } );

  it( "gets no iconic taxon chip", ( ) => {
    showScreen( stateWith( { selectedIconicTaxon: PLANTAE } ) );
    expect( iconicTaxonChip( ) ).toBeNull( );
  } );

  it( "names the AI's match, not the group, once a match arrives", ( ) => {
    showScreen( stateWith( { match: SPECIES, selectedIconicTaxon: PLANTAE } ) );
    expect( screen.getByTestId( `MatchV2.taxon.${SPECIES.taxon.id}` ) ).toBeVisible( );
    expect( screen.queryByTestId( `MatchV2.taxon.${PLANTAE.id}` ) ).toBeNull( );
  } );
} );

describe( "Match V2 header: iconic taxon chip", ( ) => {
  it.each( [
    ["online", { }],
    ["offline", { isOffline: true, usingOfflineSuggestions: true }],
  ] )( "is shown for a species match %s", ( _description, overrides ) => {
    showScreen( stateWith( { match: PLANT_SPECIES, ...overrides } ) );
    expect( iconicTaxonChip( ) ).toBeVisible( );
  } );

  it( "is shown alongside the Missing data chip", ( ) => {
    showScreen( stateWith( { observation: noLocation, match: PLANT_SPECIES } ) );
    expect( iconicTaxonChip( ) ).toBeVisible( );
    expect( missingDataChip( ) ).toBeVisible( );
  } );
} );

describe( "Match V2 header: New chip", ( ) => {
  const observed = data => ( {
    ...NO_MATCH_V2_DATA,
    hasUserObservedTaxon: { status: "success", data },
  } );
  const newChip = ( ) => screen.queryByTestId( "MatchV2.newChip" );

  it( "is shown after the iconic taxon chip for a species the person hasn't observed", ( ) => {
    showScreen( stateWith( { match: PLANT_SPECIES } ), makeActions( ), observed( false ) );
    const chips = screen.queryAllByTestId( /^MatchV2\.(iconicTaxonChip|newChip)$/ )
      .map( chip => chip.props.testID );
    expect( chips ).toEqual( ["MatchV2.iconicTaxonChip", "MatchV2.newChip"] );
  } );

  it( "is shown alongside the Missing data chip", ( ) => {
    showScreen(
      stateWith( { observation: noLocation, match: PLANT_SPECIES } ),
      makeActions( ),
      observed( false ),
    );
    expect( newChip( ) ).toBeVisible( );
    expect( missingDataChip( ) ).toBeVisible( );
  } );

  it( "isn't shown for a species the person has observed", ( ) => {
    showScreen( stateWith( { match: PLANT_SPECIES } ), makeActions( ), observed( true ) );
    expect( newChip( ) ).toBeNull( );
  } );
} );

describe( "Match V2 header: conservation status row", ( ) => {
  const taxonData = taxon => ( { ...NO_MATCH_V2_DATA, taxon } );
  const withIucn = iucn => taxonData( {
    status: "success",
    data: { id: 1, conservation_status: { authority: "IUCN Red List", iucn, status: "x" } },
  } );
  const statusRow = ( ) => screen.queryByTestId( "MatchV2.statusRow" );
  const statusChip = ( ) => screen.queryByTestId( "MatchV2.conservationStatusChip" );

  it( "shows the chip once the taxon loads with a qualifying status", ( ) => {
    showScreen( stateWith( { match: SPECIES } ), makeActions( ), withIucn( 40 ) );
    expect( screen.getByTestId( "MatchV2.statusRow" ) ).toContainElement( statusChip( ) );
  } );

  it.each( [
    ["while the taxon loads", taxonData( { status: "loading" } )],
    ["when the taxon fails to load", taxonData( { status: "error" } )],
    ["when the status gets no chip", withIucn( 10 )],
  ] )( "keeps an empty row %s", ( _description, data ) => {
    showScreen( stateWith( { match: SPECIES } ), makeActions( ), data );
    expect( statusRow( ) ).toBeVisible( );
    expect( statusChip( ) ).toBeNull( );
  } );

  it( "has no row offline", ( ) => {
    showScreen(
      stateWith( { match: SPECIES, isOffline: true, usingOfflineSuggestions: true } ),
      makeActions( ),
      withIucn( 40 ),
    );
    expect( statusRow( ) ).toBeNull( );
  } );
} );
