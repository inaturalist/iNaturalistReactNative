import {
  screen,
  userEvent,
  waitFor,
  within,
} from "@testing-library/react-native";
import ProjectDetailsContainer from "components/ProjectDetails/ProjectDetailsContainer";
import initI18next from "i18n/initI18next";
import inatjs from "inaturalistjs";
import React from "react";
import Project from "realmModels/Project";
import factory, { makeResponse } from "tests/factory";
import faker from "tests/helpers/faker";
import { queryClient, renderAppWithComponent } from "tests/helpers/render";
import setupUniqueRealm from "tests/helpers/uniqueRealm";
import { signIn, signOut } from "tests/helpers/user";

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

const realm = ( ) => global.mockRealms[__filename];

const mockUser = factory( "LocalUser", {
  login: faker.internet.username( ),
  iconUrl: faker.image.url( ),
  locale: "en",
} );

const mockAdmin = {
  user: {
    icon_url: null,
    id: faker.number.int( ),
    login: faker.internet.username( ),
  },
};

const firstTaxonRule = factory( "RemoteProjectObservationRule" );
const secondTaxonRule = factory( "RemoteProjectObservationRule" );

const mockTraditionalProject = factory( "RemoteProject", {
  admins: [mockAdmin],
  header_image_url: faker.image.url( ),
  membership_model: "open",
  project_observation_rules: [
    { id: faker.number.int( ), operand_id: null, operator: "georeferenced?" },
    { id: faker.number.int( ), operand_id: null, operator: "has_a_photo?" },
    firstTaxonRule,
    secondTaxonRule,
  ],
  project_type: "",
} );

const mockCollectionProject = factory( "RemoteProject", {
  admins: [mockAdmin],
  membership_model: "open",
  project_type: "collection",
} );

const USER_OBSERVATIONS_IN_PROJECT = 3;

// Read by the useRoute mock, so each test can open a different project
let mockProjectId = mockTraditionalProject.id;

jest.mock( "@react-navigation/native", ( ) => {
  const actualNav = jest.requireActual( "@react-navigation/native" );
  return {
    ...actualNav,
    addEventListener: () => undefined,
    useNavigation: () => ( {
      navigate: jest.fn( ),
      setOptions: jest.fn( ),
      canGoBack: jest.fn( ( ) => true ),
    } ),
    useRoute: () => ( {
      params: {
        id: mockProjectId,
      },
    } ),
  };
} );

const actor = userEvent.setup( );

const openProject = async project => {
  mockProjectId = project.id;
  inatjs.projects.fetch.mockResolvedValue( makeResponse( [project] ) );
  renderAppWithComponent( <ProjectDetailsContainer /> );
  expect( await screen.findByText( project.title ) ).toBeVisible( );
};

// The app syncs joined projects to Realm at startup, so the joined-projects
// endpoint has to agree with the membership endpoint
const setMembership = isMember => {
  inatjs.users.projects.mockResolvedValue( makeResponse( isMember
    ? [mockTraditionalProject]
    : [] ) );
  inatjs.projects.membership.mockResolvedValue( {
    total_results: isMember
      ? 1
      : 0,
    results: isMember
      ? [{ id: faker.number.int( ) }]
      : [],
  } );
};

beforeAll( async ( ) => {
  await initI18next( );
  jest.useFakeTimers( );
  inatjs.projects.posts.mockResolvedValue( makeResponse( ) );
  inatjs.observations.search.mockResolvedValue( {
    total_results: USER_OBSERVATIONS_IN_PROJECT,
    results: [],
  } );
  inatjs.observations.speciesCounts.mockResolvedValue( makeResponse( ) );
} );

beforeEach( async ( ) => {
  // Membership is cached per project, so a join or leave in one test would leak into the next
  queryClient.clear( );
  await signIn( mockUser, { realm: realm( ) } );
  inatjs.projects.join.mockReset( );
  inatjs.projects.leave.mockReset( );
} );

afterEach( ( ) => {
  signOut( { realm: realm( ) } );
} );

describe( "project detail sections", ( ) => {
  beforeEach( ( ) => setMembership( false ) );

  it( "shows About, Project Admins, and Project Rules for a traditional project", async ( ) => {
    await openProject( mockTraditionalProject );

    expect( screen.getByText( "Traditional Project" ) ).toBeVisible( );
    expect( screen.getByText( "ABOUT" ) ).toBeVisible( );
    expect( screen.getByText( mockTraditionalProject.description ) ).toBeVisible( );
    expect( screen.getByText( "PROJECT ADMINS" ) ).toBeVisible( );
    expect( screen.getByText( mockAdmin.user.login ) ).toBeVisible( );
    expect( screen.getByText( "PROJECT RULES" ) ).toBeVisible( );
    expect( screen.getByText( "• must be georeferenced" ) ).toBeVisible( );
    expect( screen.getByText( "• must have a photo" ) ).toBeVisible( );
    // Rules sharing an operator are alternatives, so they read as one "or" sentence
    expect( screen.getByText(
      `• must be in taxon ${firstTaxonRule.taxon.name} `
      + `or must be in taxon ${secondTaxonRule.taxon.name}`,
    ) ).toBeVisible( );
  } );

  it( "shows no Project Rules section for a collection project", async ( ) => {
    await openProject( mockCollectionProject );

    expect( screen.getByText( "Collection Project" ) ).toBeVisible( );
    expect( screen.getByText( "ABOUT" ) ).toBeVisible( );
    expect( screen.getByText( "PROJECT ADMINS" ) ).toBeVisible( );
    expect( screen.queryByText( "PROJECT RULES" ) ).toBeNull( );
  } );
} );

describe( "joining a traditional project", ( ) => {
  beforeEach( ( ) => {
    setMembership( false );
    realm( ).write( ( ) => {
      realm( ).delete( realm( ).objects( "Project" ) );
    } );
    inatjs.projects.join.mockImplementation( async ( ) => {
      setMembership( true );
      return {};
    } );
  } );

  const openJoinSheet = async ( ) => {
    await openProject( mockTraditionalProject );
    expect( screen.getByText( "JOIN PROJECT" ) ).toBeVisible( );
    await actor.press( screen.getByText( "JOIN" ) );
    const joinSheet = await screen.findByTestId( "JoinSheet" );
    expect( within( joinSheet ).getByText( "LOCATION PERMISSIONS" ) ).toBeVisible( );
    expect( within( joinSheet ).getByText(
      "Do you want to make your private/obscured observation coordinates visible "
      + "to the project curators?",
    ) ).toBeVisible( );
    return joinSheet;
  };

  it( "offers three location permission options, defaulting to observer-added only", async ( ) => {
    const joinSheet = await openJoinSheet( );

    expect( within( joinSheet ).getByLabelText(
      "Yes, but only if I add the observation to the project myself",
    ) ).toBeChecked( );
    expect( within( joinSheet ).getByLabelText(
      "Yes, no matter who adds the observation to the project",
    ) ).not.toBeChecked( );
    expect( within( joinSheet ).getByLabelText( "No" ) ).not.toBeChecked( );
  } );

  it.each( [
    ["Yes, but only if I add the observation to the project myself", "observer"],
    ["Yes, no matter who adds the observation to the project", "any"],
    ["No", "none"],
  ] )( "joins with \"%s\" sent as %s in a single request", async ( label, access ) => {
    const joinSheet = await openJoinSheet( );

    await actor.press( within( joinSheet ).getByLabelText( label ) );
    await actor.press( within( joinSheet ).getByText( "CONFIRM & JOIN" ) );

    await waitFor( ( ) => {
      expect( inatjs.projects.join ).toHaveBeenCalledTimes( 1 );
    } );
    expect( inatjs.projects.join ).toHaveBeenCalledWith(
      expect.objectContaining( {
        id: mockTraditionalProject.id,
        project_user: { preferred_curator_coordinate_access: access },
      } ),
      expect.anything( ),
    );
    // The joined project is cached so it is available in the chooser offline
    await waitFor( ( ) => {
      expect(
        realm( ).objectForPrimaryKey( "Project", mockTraditionalProject.id ),
      ).not.toBeNull( );
    } );
    expect( await screen.findByText( "MANAGE MEMBERSHIP" ) ).toBeVisible( );
    expect( screen.queryByTestId( "JoinSheet" ) ).toBeNull( );
  } );

  it( "does not join when the sheet is cancelled", async ( ) => {
    const joinSheet = await openJoinSheet( );

    await actor.press( within( joinSheet ).getByText( "CANCEL" ) );

    await waitFor( ( ) => {
      expect( screen.queryByTestId( "JoinSheet" ) ).toBeNull( );
    } );
    expect( inatjs.projects.join ).not.toHaveBeenCalled( );
    expect( realm( ).objectForPrimaryKey( "Project", mockTraditionalProject.id ) ).toBeNull( );
  } );
} );

describe( "leaving a traditional project", ( ) => {
  beforeEach( ( ) => {
    setMembership( true );
    Project.upsertRemoteProjects( [mockTraditionalProject], realm( ) );
    inatjs.projects.leave.mockImplementation( async ( ) => {
      setMembership( false );
      return {};
    } );
  } );

  const openLeaveSheet = async ( ) => {
    await openProject( mockTraditionalProject );
    expect( await screen.findByText( "MANAGE MEMBERSHIP" ) ).toBeVisible( );
    await actor.press( screen.getByText( "LEAVE PROJECT" ) );
    const leaveSheet = await screen.findByTestId( "LeaveSheet" );
    expect( within( leaveSheet ).getByText( "LEAVE PROJECT?" ) ).toBeVisible( );
    return leaveSheet;
  };

  const KEEP_LABEL = "Leave your observations in this project";
  const REVOKE_LABEL = "Leave your observations in this project but prevent curators "
    + "from viewing their hidden coordinates";
  const REMOVE_LABEL = "Remove all your observations from this project "
    + `(${USER_OBSERVATIONS_IN_PROJECT})`;

  it( "offers three retention options, defaulting to keeping observations", async ( ) => {
    const leaveSheet = await openLeaveSheet( );

    expect( within( leaveSheet ).getByLabelText( KEEP_LABEL ) ).toBeChecked( );
    expect( within( leaveSheet ).getByLabelText( REVOKE_LABEL ) ).not.toBeChecked( );
    expect( within( leaveSheet ).getByLabelText( REMOVE_LABEL ) ).not.toBeChecked( );
  } );

  it.each( [
    [KEEP_LABEL, "true"],
    [REVOKE_LABEL, "revoke"],
    [REMOVE_LABEL, "false"],
  ] )( "leaves with \"%s\" sent as keep=%s", async ( label, keep ) => {
    const leaveSheet = await openLeaveSheet( );

    await actor.press( within( leaveSheet ).getByLabelText( label ) );
    await actor.press( within( leaveSheet ).getByText( "LEAVE" ) );

    await waitFor( ( ) => {
      expect( inatjs.projects.leave ).toHaveBeenCalledTimes( 1 );
    } );
    expect( inatjs.projects.leave ).toHaveBeenCalledWith(
      expect.objectContaining( {
        id: mockTraditionalProject.id,
        keep,
      } ),
      expect.anything( ),
    );
    // A project the user left is no longer offered in the chooser
    await waitFor( ( ) => {
      expect(
        realm( ).objectForPrimaryKey( "Project", mockTraditionalProject.id ),
      ).toBeNull( );
    } );
    expect( await screen.findByText( "JOIN PROJECT" ) ).toBeVisible( );
  } );

  it( "stays in the project when the sheet is cancelled", async ( ) => {
    const leaveSheet = await openLeaveSheet( );

    await actor.press( within( leaveSheet ).getByText( "CANCEL" ) );

    await waitFor( ( ) => {
      expect( screen.queryByTestId( "LeaveSheet" ) ).toBeNull( );
    } );
    expect( inatjs.projects.leave ).not.toHaveBeenCalled( );
    expect(
      realm( ).objectForPrimaryKey( "Project", mockTraditionalProject.id ),
    ).not.toBeNull( );
  } );
} );
