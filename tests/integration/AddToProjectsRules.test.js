import {
  act,
  screen,
  userEvent,
  within,
} from "@testing-library/react-native";
import inatjs from "inaturalistjs";
import Project from "realmModels/Project";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";
import factory, { makeResponse } from "tests/factory";
import { mockInteractionManagerRunAfterInteractions } from "tests/helpers/addObsBottomSheet";
import faker from "tests/helpers/faker";
import { renderAppWithObservations } from "tests/helpers/render";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import setStoreStateLayout from "tests/helpers/setStoreStateLayout";
import setupUniqueRealm from "tests/helpers/uniqueRealm";
import { signIn, signOut } from "tests/helpers/user";

// We're explicitly using navigation here
jest.unmock( "@react-navigation/native" );

// UNIQUE REALM SETUP
const mockRealmIdentifier = __filename;
const { mockRealmModelsIndex, uniqueRealmBeforeAll, uniqueRealmAfterAll }
  = setupUniqueRealm( mockRealmIdentifier );
jest.mock( "realmModels/index", () => mockRealmModelsIndex );
jest.mock( "providers/contexts", () => {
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

const actor = userEvent.setup( );
const realm = ( ) => global.mockRealms[__filename];

const mockUser = factory( "LocalUser", {
  login: faker.internet.username( ),
  iconUrl: faker.image.url( ),
  locale: "en",
} );

// Spread instead of factory overrides: factoria merges arrays, so an empty
// override would keep the default required field
const projectWithoutFields = overrides => ( {
  ...factory( "RemoteProject" ),
  project_observation_fields: [],
  ...overrides,
} );

// Membership rules only, so a failing rule is the only thing that can block
const georeferencedProject = projectWithoutFields( {
  project_observation_rules: [
    { id: faker.number.int( ), operand_id: null, operator: "georeferenced?" },
  ],
} );

const photoRuleProject = projectWithoutFields( {
  project_observation_rules: [
    { id: faker.number.int( ), operand_id: null, operator: "has_a_photo?" },
  ],
} );

// rule_preferences are search filters on traditional projects, not rules the
// server enforces when adding an observation
const preferencesOnlyProject = projectWithoutFields( {
  rule_preferences: [{ field: "photos", value: "true" }],
} );

const requiredFieldProject = factory( "RemoteProject" );

const joinedProjects = [
  georeferencedProject,
  photoRuleProject,
  preferencesOnlyProject,
  requiredFieldProject,
];

// Passes the ObsEdit evidence check without a photo
const observationWithLocation = overrides => factory( "LocalObservation", {
  latitude: 1.2345,
  longitude: 1.2345,
  observed_on_string: "2024-05-01",
  ...overrides,
} );

const projectIdsInFlow = ( ) => (
  useStore.getState( ).currentObservation?.projectObservations ?? []
).filter( po => !po._pendingRemoval && !po._pending_deletion )
  .map( po => po.projectId );

const openObsEdit = async observation => {
  await renderAppWithObservations( [observation], __filename );
  await actor.press( await screen.findByTestId(
    `MyObservations.obsGridItem.${observation.uuid}`,
  ) );
};

const openChooser = async observation => {
  await openObsEdit( observation );
  await actor.press( await screen.findByLabelText( /Add to Projects|Added to \d+ Project/ ) );
  expect( await screen.findByTestId( "add-to-projects" ) ).toBeVisible( );
};

const toggleProject = async project => {
  await actor.press( await screen.findByTestId( `AddToProjects.project.${project.id}` ) );
};

beforeAll( ( ) => {
  jest.useFakeTimers( );
  mockInteractionManagerRunAfterInteractions( );
} );

beforeEach( async ( ) => {
  setStoreStateLayout( { isDefaultMode: false } );
  setStoreStateFeatureFlags( { [FeatureFlag.TraditionalProjectsEnabled]: true } );
  inatjs.users.projects.mockResolvedValue( makeResponse( joinedProjects ) );
  inatjs.observations.create.mockClear( );
  await signIn( mockUser, { realm: realm( ) } );
} );

afterEach( ( ) => {
  signOut( { realm: realm( ) } );
} );

describe( "membership rules in the project chooser", ( ) => {
  global.withAnimatedTimeTravelEnabled( { skipFakeTimers: true } );

  it( "blocks SAVE while a membership rule fails", async ( ) => {
    await openChooser( factory( "LocalObservation" ) );
    await toggleProject( georeferencedProject );

    const ruleRow = await screen.findByTestId(
      `ProjectRuleRow.${georeferencedProject.id}.georeferenced?`,
    );
    expect( within( ruleRow ).getByText( "Location" ) ).toBeVisible( );
    expect( within( ruleRow ).getByText( "This observation must have a location." ) )
      .toBeVisible( );

    await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

    expect( screen.getByTestId( "add-to-projects" ) ).toBeVisible( );
    expect( projectIdsInFlow( ) ).not.toContain( georeferencedProject.id );
  } );

  it( "saves when every membership rule passes", async ( ) => {
    await openChooser( observationWithLocation( ) );
    await toggleProject( georeferencedProject );
    expect( await screen.findByTestId(
      `ProjectRuleRow.${georeferencedProject.id}.georeferenced?`,
    ) ).toBeVisible( );

    await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

    expect( await screen.findByLabelText( /Added to 1 Project/ ) ).toBeVisible( );
    expect( projectIdsInFlow( ) ).toEqual( [georeferencedProject.id] );
  } );

  it( "does not block SAVE on rule preferences alone", async ( ) => {
    // No photo, although the project prefers observations with photos
    await openChooser( factory( "LocalObservation" ) );
    await toggleProject( preferencesOnlyProject );

    await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

    expect( await screen.findByLabelText( /Added to 1 Project/ ) ).toBeVisible( );
    expect( projectIdsInFlow( ) ).toEqual( [preferencesOnlyProject.id] );
  } );
} );

// Observations can be in a project without passing through the chooser, e.g.
// one downloaded from the server, so ObsEdit checks again before uploading.
// it.failing: the gate is not built yet (MOB-1688). Drop .failing once it is.
describe( "project checks on ObsEdit upload", ( ) => {
  const observationInProject = project => observationWithLocation( {
    projectObservations: [{ uuid: faker.string.uuid( ), projectId: project.id }],
  } );

  const expectUploadBlocked = async observation => {
    await openObsEdit( observation );
    await actor.press( await screen.findByTestId( "ObsEdit.uploadButton" ) );
    // Give an upload that wasn't blocked time to start
    await act( async ( ) => {
      jest.advanceTimersByTime( 1000 );
    } );

    expect( inatjs.observations.create ).not.toHaveBeenCalled( );
    expect( useStore.getState( ).uploadQueue ).not.toContain( observation.uuid );
    expect( screen.getByTestId( "ObsEdit.uploadButton" ) ).toBeVisible( );
  };

  beforeEach( ( ) => {
    // The check reads the joined-project cache, so it also works offline
    Project.upsertRemoteProjects( joinedProjects, realm( ) );
    // An upload that wasn't blocked stalls here instead of logging errors
    inatjs.observations.create.mockReturnValue( new Promise( ( ) => { } ) );
  } );

  afterEach( ( ) => {
    inatjs.observations.create.mockReset( );
  } );

  it.failing( "blocks upload when a required project field is empty", async ( ) => {
    await expectUploadBlocked( observationInProject( requiredFieldProject ) );
  } );

  it.failing( "blocks upload when a membership rule fails", async ( ) => {
    await expectUploadBlocked( observationInProject( photoRuleProject ) );
  } );
} );
