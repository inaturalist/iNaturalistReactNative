import { screen, userEvent, waitFor } from "@testing-library/react-native";
import inatjs from "inaturalistjs";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";
import factory, { makeResponse } from "tests/factory";
import {
  mockInteractionManagerRunAfterInteractions,
} from "tests/helpers/addObsBottomSheet";
import faker from "tests/helpers/faker";
import { renderAppWithObservations } from "tests/helpers/render";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import setStoreStateLayout from "tests/helpers/setStoreStateLayout";
import setupUniqueRealm from "tests/helpers/uniqueRealm";
import { signIn, signOut } from "tests/helpers/user";

// We're explicitly testing navigation here so we want react-navigation
// working normally
jest.unmock( "@react-navigation/native" );

// // UNIQUE REALM SETUP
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
// // /UNIQUE REALM SETUP

const actor = userEvent.setup( );

const mockUser = factory( "LocalUser", {
  login: faker.internet.username(),
  iconUrl: faker.image.url(),
  locale: "en",
} );

const observation = factory( "LocalObservation", {
  _created_at: faker.date.past(),
  taxon: factory( "LocalTaxon", {
    name: faker.person.firstName(),
  } ),
} );

const mockObservations = [observation];

const mockProject = factory( "RemoteProject", {
  title: faker.lorem.sentence(),
  icon: faker.image.url(),
  header_image_url: faker.image.url(),
  description: faker.lorem.paragraph(),
  project_type: "",
  user_ids: [faker.number.int()],
} );

// Has no required fields, so selecting it is always valid
const mockProjectWithoutFields = {
  ...factory( "RemoteProject", { title: faker.lorem.sentence(), project_type: "" } ),
  project_observation_fields: [],
};

const attachedObservation = factory( "LocalObservation", {
  _created_at: faker.date.past(),
  taxon: factory( "LocalTaxon", {
    name: faker.person.firstName(),
  } ),
  projectObservations: [
    factory( "LocalProjectObservation", {
      projectId: mockProject.id,
      needsSync: jest.fn( () => true ),
      wasSynced: jest.fn( () => false ),
    } ),
  ],
} );

const mockAttachedObservations = [attachedObservation];

beforeAll( async () => {
  jest.useFakeTimers();
  mockInteractionManagerRunAfterInteractions();
  inatjs.users.projects.mockResolvedValue( makeResponse( [
    mockProject,
    mockProjectWithoutFields,
  ] ) );
} );

beforeEach( () => {
  setStoreStateLayout( {
    isDefaultMode: false,
  } );
  setStoreStateFeatureFlags( {
    [FeatureFlag.TraditionalProjectsEnabled]: true,
  } );
} );

describe( "AddToProjects from ObsEdit", ( ) => {
  global.withAnimatedTimeTravelEnabled( { skipFakeTimers: true } );

  beforeEach( async () => {
    await signIn( mockUser, { realm: global.mockRealms[__filename] } );
  } );

  afterEach( () => {
    signOut( { realm: global.mockRealms[__filename] } );
  } );

  async function navigateToAddToProjectsViaObsEdit( observations ) {
    // Nav to ObsEdit
    await renderAppWithObservations( observations, __filename );
    const observationGridItem = await screen.findByTestId(
      `MyObservations.obsGridItem.${observations[0].uuid}`,
    );
    await actor.press( observationGridItem );
    // Nav to Add To Projects
    const addToProjectsRow = await screen.findByLabelText(
      /Add to Projects|Added to \d+ Project/,
    );
    await actor.press( addToProjectsRow );
    await screen.findByTestId( "add-to-projects" );
    // Assert on Add To Projects screen
    expect( screen.getByTestId( "add-to-projects" ) ).toBeVisible();
    expect( screen.getByText( "ADD TO PROJECTS" ) ).toBeVisible();
  }

  async function selectProject( project ) {
    await actor.press( await screen.findByTestId( `AddToProjects.project.${project.id}` ) );
  }

  async function fillRequiredField( value ) {
    await screen.findByText(
      mockProject.project_observation_fields[0].observation_field.name,
    );
    const textInput = screen.getAllByPlaceholderText( "Enter a response" ).find(
      node => typeof node.props.onChangeText === "function",
    );
    jest.useRealTimers();
    try {
      await actor.type( textInput, value );
    } finally {
      jest.useFakeTimers();
    }
  }

  async function pressHeaderBack( ) {
    await actor.press( await screen.findByTestId( "header-back-button" ) );
  }

  it( "should show the chooser", async () => {
    await navigateToAddToProjectsViaObsEdit( mockObservations );
    // Assert on chooser
    expect( screen.getByTestId( "AddToProjects.list" ) ).toBeVisible( );
    expect( screen.getByTestId( `AddToProjects.project.${mockProject.id}` ) ).toBeVisible( );
  } );

  it( "should stay on the chooser when SAVE is blocked by missing required fields", async ( ) => {
    // Default for project factory is to create with one required POF
    await navigateToAddToProjectsViaObsEdit( mockObservations );
    await actor.press( screen.getByTestId( `AddToProjects.project.${mockProject.id}` ) );
    const saveButton = screen.getByTestId( "AddToProjects.saveButton" );
    expect( saveButton ).not.toBeDisabled( );
    await actor.press( saveButton );
    // Assert we are still on Add To Projects
    expect( await screen.findByTestId( "MissingInfoSheet" ) ).toBeVisible( );
    // Assert on Add To Projects screen
    expect( screen.getByTestId( "add-to-projects" ) ).toBeVisible();
    expect( screen.getByText( "ADD TO PROJECTS" ) ).toBeVisible();
    expect( screen.queryByText( /Edit Observation/ ) ).toBeNull( );
  } );

  it( "should return to ObsEdit when the header back button is pressed", async () => {
    // Default for project factory is to create with one required POF
    await navigateToAddToProjectsViaObsEdit( mockObservations );
    const backButton = await screen.findByTestId( "header-back-button" );
    await actor.press( backButton );
    // Assert on ObsEdit
    await waitFor( ( ) => {
      expect( screen.getByText( /Edit Observation/ ) ).toBeVisible( );
    } );
    expect( screen.queryByText( "ADD TO PROJECTS" ) ).toBeNull( );
  } );

  it( "should return to ObsEdit after SAVE with a valid selection change", async () => {
    // Default for project factory is to create with one required POF
    await navigateToAddToProjectsViaObsEdit( mockObservations );
    // Open chooser and fill required OFV
    await actor.press( screen.getByTestId( `AddToProjects.project.${mockProject.id}` ) );
    await fillRequiredField( "forest edge" );
    // Save
    const saveButton = screen.getByTestId( "AddToProjects.saveButton" );
    expect( saveButton ).not.toBeDisabled();
    await actor.press( saveButton );
    // Assert on ObsEdit
    await waitFor( () => {
      expect( screen.getByText( /Edit Observation/ ) ).toBeVisible();
    } );
    expect( screen.queryByText( "ADD TO PROJECTS" ) ).toBeNull();
  } );

  it( "should keep a valid selection and its field values after header back", async () => {
    await navigateToAddToProjectsViaObsEdit( mockObservations );
    await selectProject( mockProject );
    await fillRequiredField( "forest edge" );
    await pressHeaderBack( );

    // Back on ObsEdit, then open the chooser again
    await actor.press( await screen.findByLabelText( /Added to 1 Project/ ) );
    const projectRow = await screen.findByTestId( `AddToProjects.project.${mockProject.id}` );
    expect( projectRow ).toBeChecked( );
    expect( screen.getByDisplayValue( "forest edge" ) ).toBeVisible( );
  } );

  it( "should only keep completed projects after header back and LEAVE", async () => {
    await navigateToAddToProjectsViaObsEdit( mockObservations );
    await selectProject( mockProject );
    await selectProject( mockProjectWithoutFields );
    await pressHeaderBack( );

    expect( await screen.findByTestId( "MissingInfoSheet" ) ).toBeVisible( );
    expect( screen.getByTestId( "add-to-projects" ) ).toBeVisible( );

    await actor.press( screen.getByText( "LEAVE" ) );
    expect( await screen.findByLabelText( /Added to 1 Project/ ) ).toBeVisible( );
    expect( screen.queryByTestId( "add-to-projects" ) ).toBeNull( );
    expect(
      useStore.getState( ).currentObservation.projectObservations.map( po => po.projectId ),
    ).toEqual( [mockProjectWithoutFields.id] );
  } );

  it( "should open the chooser with an attached project pre-selected", async () => {
    // Default for project factory is to create with one required POF
    await navigateToAddToProjectsViaObsEdit( mockAttachedObservations );

    const projectRow = screen.getByTestId( `AddToProjects.project.${mockProject.id}` );
    expect( projectRow.props.accessibilityState?.checked ).toBe( true );
  } );
} );
