// Choosing your own ID on Match V2 (MOB-2020), with taxon search, Observation
// Edit and the taxon page rendered for real
import { screen, userEvent, waitFor } from "@testing-library/react-native";
import * as apiError from "api/error";
import MatchTaxonSearchScreen from "components/Match/MatchTaxonSearchScreen";
import ObsEdit from "components/ObsEdit/ObsEdit";
import TaxonDetails from "components/TaxonDetails/TaxonDetails";
import initI18next from "i18n/initI18next";
import inatjs from "inaturalistjs";
import Taxon from "realmModels/Taxon";
import * as saveObservationModule from "sharedHelpers/saveObservation";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";
import factory, { makeResponse } from "tests/factory";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import setupUniqueRealm from "tests/helpers/uniqueRealm";

import { renderMatch } from "./MatchRequirements/matchHarness";
import {
  ICONIC_TAXA,
  makeNewObservation,
  makeWorld,
  suggestion,
  TAXA,
  taxaResponse,
} from "./MatchRequirements/matchWorld";

jest.unmock( "@react-navigation/native" );

jest.mock(
  "@react-native-community/netinfo",
  ( ) => jest.requireActual( "./MatchRequirements/mockNetInfo" ).default( ),
);

jest.mock( "sharedHooks/useSuggestions/suggestionComparisonExperiment", ( ) => ( {
  startOfflineExperimentInBackground: jest.fn( ),
} ) );

// UNIQUE REALM SETUP
const mockRealmIdentifier = __filename;
const { mockRealmModelsIndex, uniqueRealmBeforeAll, uniqueRealmAfterAll } = setupUniqueRealm(
  mockRealmIdentifier,
);
jest.mock( "realmModels/index", ( ) => mockRealmModelsIndex );
jest.mock( "providers/contexts", ( ) => {
  const originalModule = jest.requireActual( "providers/contexts" );
  const { makeRealmHooks } = jest.requireActual( "tests/helpers/uniqueRealm" );
  return {
    __esModule: true,
    ...originalModule,
    RealmContext: {
      ...originalModule.RealmContext,
      ...makeRealmHooks( __filename ),
    },
  };
} );
beforeAll( uniqueRealmBeforeAll );
afterAll( uniqueRealmAfterAll );
// /UNIQUE REALM SETUP

const world = makeWorld( );
const realm = ( ) => global.mockRealms[mockRealmIdentifier];
const savedObservation = uuid => realm( ).objectForPrimaryKey( "Observation", uuid );
const actualHandleError = jest.requireActual( "api/error" ).default;
const actor = userEvent.setup( { advanceTimers: jest.advanceTimersByTime } );

// A taxon the AI never suggests
const MONARCH = factory( "RemoteTaxon", {
  id: 48662,
  name: "Danaus plexippus",
  preferred_common_name: "Monarch",
  rank: "species",
  rank_level: 10,
  iconic_taxon_name: "Insecta",
  ancestor_ids: [1, 47158, 48662],
} );

const AI_RESULTS = [
  suggestion( TAXA.cupPlant, 95 ),
  suggestion( TAXA.compassPlant, 30 ),
];

beforeAll( async ( ) => {
  await initI18next( );
  jest.useFakeTimers( );
} );

beforeEach( ( ) => {
  world.reset( );
  realm( ).write( ( ) => realm( ).deleteAll( ) );
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } );
  jest.spyOn( apiError, "default" ).mockImplementation( ( e, options ) => {
    const result = actualHandleError( e, options );
    if ( options?.throw === false ) {
      return result.catch( ( ) => undefined );
    }
    return result;
  } );
  inatjs.taxa.fetch.mockResolvedValue( taxaResponse( [TAXA.cupPlant] ) );
  inatjs.search.mockResolvedValue( makeResponse( [{ taxon: MONARCH }] ) );
} );

afterEach( ( ) => {
  setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: null } );
  useStore.setState( { observations: [], currentObservation: null } );
} );

const shownTaxon = id => screen.findByTestId( `MatchV2.taxon.${id}` );
const currentObservation = ( ) => useStore.getState( ).currentObservation;

const showMatch = async ( {
  results = AI_RESULTS,
  observation = makeNewObservation( { latitude: 41.5, longitude: -93.6, positional_accuracy: 5 } ),
} = {} ) => {
  world.setObservation( observation );
  const view = renderMatch( {
    from: "Camera",
    screens: { MatchTaxonSearchScreen, ObsEdit, TaxonDetails },
  } );
  await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 1 ) );
  await world.respondOnline( results );
  await waitFor( ( ) => expect(
    screen.queryByText( "Analyzing for the best identification..." ),
  ).toBeNull( ) );
  return { ...view, uuid: observation.uuid };
};

const openSearch = async ( ) => {
  if ( !screen.queryByTestId( "MatchV2.chooseOwnId" ) ) {
    await actor.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
  }
  await actor.press( screen.getByTestId( "MatchV2.chooseOwnId" ) );
};

const pickInSearch = async taxon => {
  await actor.type( await screen.findByTestId( "SearchTaxon" ), taxon.name );
  await world.advance( 1_000 );
  await actor.press( await screen.findByTestId( `Search.taxa.${taxon.id}` ) );
};

const chooseMonarch = async ( ) => {
  await openSearch( );
  await pickInSearch( MONARCH );
  await shownTaxon( MONARCH.id );
};

describe( "choosing your own ID on Match V2", ( ) => {
  it( "returns to Match with the picked taxon and saves nothing", async ( ) => {
    const { stack, uuid } = await showMatch( );
    await chooseMonarch( );
    expect( stack( ) ).toEqual( ["Camera", "Match"] );
    expect( screen.getByText( "CHOOSE ANOTHER ID" ) ).toBeVisible( );
    expect( savedObservation( uuid ) ).toBeNull( );
  } );

  it.each( [
    ["the AI had a match", AI_RESULTS],
    ["the AI found nothing", []],
  ] )( "saves the pick as the person's own ID when %s", async ( _description, results ) => {
    const { currentRoute, uuid } = await showMatch( { results } );
    await chooseMonarch( );
    await actor.press( screen.getByText( "SAVE" ) );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
    expect( savedObservation( uuid ) ).toMatchObject( {
      taxon: { id: MONARCH.id, name: MONARCH.name },
      owners_identification_from_vision: false,
    } );
  } );

  it( "opens Observation Edit with the pick as the person's own ID, and keeps it after "
    + "coming back", async ( ) => {
    const { currentRoute } = await showMatch( );
    await chooseMonarch( );
    await actor.press( screen.getByTestId( "MatchV2.edit" ) );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "ObsEdit" ) );
    expect( await screen.findByText( MONARCH.preferred_common_name ) ).toBeVisible( );
    expect( currentObservation( ) ).toMatchObject( {
      taxon: { id: MONARCH.id },
      owners_identification_from_vision: false,
    } );
    await world.advance( 1_000 );
    await actor.press( screen.getByTestId( "ObsEdit.BackButton" ) );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "Match" ) );
    expect( await shownTaxon( MONARCH.id ) ).toBeVisible( );
  } );

  it( "keeps the pick when a GPS fix brings new AI results", async ( ) => {
    await showMatch( { observation: makeNewObservation( ) } );
    await chooseMonarch( );
    await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
    await world.respondOnline( [suggestion( TAXA.rosinweed, 90 )] );
    await actor.press( await screen.findByTestId( "MatchV2.otherMatchesRow" ) );
    await screen.findByTestId( `MatchV2.alternative.${TAXA.rosinweed.id}` );
    expect( await shownTaxon( MONARCH.id ) ).toBeVisible( );
  } );

  it( "goes back to an AI ID when the person taps another match", async ( ) => {
    const { currentRoute, uuid } = await showMatch( );
    await chooseMonarch( );
    await actor.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    await actor.press( screen.getByTestId( `MatchV2.alternative.${TAXA.compassPlant.id}` ) );
    await shownTaxon( TAXA.compassPlant.id );
    await actor.press( screen.getByText( "SAVE" ) );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
    expect( savedObservation( uuid ) ).toMatchObject( {
      taxon: { id: TAXA.compassPlant.id },
      owners_identification_from_vision: true,
    } );
  } );

  it( "takes the same pick again after the person switched to another match", async ( ) => {
    await showMatch( );
    await chooseMonarch( );
    await actor.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    await actor.press( screen.getByTestId( `MatchV2.alternative.${TAXA.compassPlant.id}` ) );
    await shownTaxon( TAXA.compassPlant.id );
    await openSearch( );
    await pickInSearch( MONARCH );
    expect( await shownTaxon( MONARCH.id ) ).toBeVisible( );
  } );

  it( "replaces the pick from the header's pencil", async ( ) => {
    await showMatch( );
    await chooseMonarch( );
    inatjs.search.mockResolvedValue( makeResponse( [{ taxon: TAXA.silphium }] ) );
    await actor.press( screen.getByTestId( "MatchV2.editId" ) );
    await pickInSearch( TAXA.silphium );
    expect( await shownTaxon( TAXA.silphium.id ) ).toBeVisible( );
  } );

  it( "does not treat a group being saved as the person's pick", async ( ) => {
    realm( ).write( ( ) => {
      ICONIC_TAXA.forEach( iconic => {
        realm( ).create( "Taxon", { ...iconic, isIconic: true }, "modified" );
      } );
    } );
    const group = ICONIC_TAXA[0];
    await showMatch( { results: [] } );
    await actor.press( await screen.findByTestId( `MatchV2.iconicPicker.${group.id}` ) );
    const saveSpy = jest.spyOn( saveObservationModule, "default" )
      .mockImplementation( ( ) => new Promise( ( ) => {} ) );
    try {
      await actor.press( screen.getByText( "SAVE" ) );
      await world.advance( 500 );
      expect( screen.getByTestId( `MatchV2.iconicPicker.${group.id}` ) ).toBeVisible( );
      expect( screen.queryByText( "CHOOSE ANOTHER ID" ) ).toBeNull( );
    } finally {
      saveSpy.mockRestore( );
    }
  } );

  describe( "after picking a group in no ID", ( ) => {
    const group = ICONIC_TAXA[0];

    const pickGroupThenMonarch = async ( ) => {
      realm( ).write( ( ) => {
        ICONIC_TAXA.forEach( iconic => {
          realm( ).create( "Taxon", { ...iconic, isIconic: true }, "modified" );
        } );
      } );
      const view = await showMatch( { results: [], observation: makeNewObservation( ) } );
      await actor.press( await screen.findByTestId( `MatchV2.iconicPicker.${group.id}` ) );
      await chooseMonarch( );
      return view;
    };

    it( "saves the taxon picked in search instead of the group", async ( ) => {
      const { currentRoute, uuid } = await pickGroupThenMonarch( );
      await actor.press( screen.getByText( "SAVE" ) );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( uuid ) ).toMatchObject( {
        taxon: { id: MONARCH.id },
        owners_identification_from_vision: false,
      } );
    } );

    it( "switches to an AI match that arrived later instead of back to the group", async ( ) => {
      const { currentRoute, uuid } = await pickGroupThenMonarch( );
      await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
      await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
      await world.respondOnline( [suggestion( TAXA.rosinweed, 90 )] );
      await actor.press( await screen.findByTestId( "MatchV2.otherMatchesRow" ) );
      await actor.press(
        await screen.findByTestId( `MatchV2.alternative.${TAXA.rosinweed.id}` ),
      );
      await shownTaxon( TAXA.rosinweed.id );
      await actor.press( screen.getByText( "SAVE" ) );
      await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
      expect( savedObservation( uuid ) ).toMatchObject( {
        taxon: { id: TAXA.rosinweed.id },
        owners_identification_from_vision: true,
      } );
    } );
  } );

  it( "goes back to a chosen match that newer AI results left out", async ( ) => {
    await showMatch( { observation: makeNewObservation( ) } );
    await actor.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    await actor.press( screen.getByTestId( `MatchV2.alternative.${TAXA.compassPlant.id}` ) );
    await shownTaxon( TAXA.compassPlant.id );
    await world.deliverGpsFix( { latitude: 10, longitude: 20 } );
    await waitFor( ( ) => expect( world.onlineCalls( ) ).toHaveLength( 2 ) );
    await world.respondOnline( [suggestion( TAXA.rosinweed, 90 )] );
    await screen.findByTestId( "MatchV2.otherMatchesRow" );
    await chooseMonarch( );
    await actor.press( screen.getByTestId( "MatchV2.otherMatchesRow" ) );
    await actor.press(
      await screen.findByTestId( `MatchV2.alternative.${TAXA.compassPlant.id}` ),
    );
    expect( await shownTaxon( TAXA.compassPlant.id ) ).toBeVisible( );
  } );

  it( "picks a taxon stored on the device while offline", async ( ) => {
    realm( ).write( ( ) => {
      realm( ).create( "Taxon", Taxon.forUpdate( MONARCH ), "modified" );
    } );
    const { currentRoute, uuid } = await showMatch( );
    await world.setNetwork( false );
    inatjs.search.mockClear( );
    await chooseMonarch( );
    expect( inatjs.search ).not.toHaveBeenCalled( );
    await actor.press( screen.getByText( "SAVE" ) );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
    expect( savedObservation( uuid ) ).toMatchObject( {
      taxon: { id: MONARCH.id },
      owners_identification_from_vision: false,
    } );
  } );
} );

describe( "taxon search opened from the taxon page", ( ) => {
  const openSearchFromTaxonPage = async ( ) => {
    await actor.press( await screen.findByText( "LEARN MORE ABOUT THIS SPECIES" ) );
    await actor.press( await screen.findByLabelText( "Search" ) );
  };

  it( "returns to Match with the pick on V2", async ( ) => {
    const { stack, uuid } = await showMatch( );
    await openSearchFromTaxonPage( );
    await pickInSearch( MONARCH );
    await shownTaxon( MONARCH.id );
    expect( stack( ) ).toEqual( ["Camera", "Match"] );
    expect( savedObservation( uuid ) ).toBeNull( );
  } );

  it( "saves the pick and leaves on V1", async ( ) => {
    setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: false } );
    const { currentRoute, uuid } = await showMatch( );
    await openSearchFromTaxonPage( );
    await pickInSearch( MONARCH );
    await waitFor( ( ) => expect( currentRoute( ).name ).toBe( "TabNavigator" ) );
    expect( savedObservation( uuid ) ).toMatchObject( {
      taxon: { id: MONARCH.id },
      owners_identification_from_vision: false,
    } );
  } );
} );
