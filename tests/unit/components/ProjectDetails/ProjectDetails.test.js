import { screen, userEvent } from "@testing-library/react-native";
import ProjectDetails from "components/ProjectDetails/ProjectDetails";
import ProjectDetailsContainer from "components/ProjectDetails/ProjectDetailsContainer";
import React from "react";
import factory from "tests/factory";
import faker from "tests/helpers/faker";
import { renderComponent, wrapInQueryClientContainer } from "tests/helpers/render";

const mockProject = factory( "RemoteProject", {
  admins: [
    {
      user: factory( "RemoteUser", { login: "admin_one" } ),
    },
    {
      user: factory( "RemoteUser", { login: "admin_two" } ),
    },
  ],
  title: faker.lorem.sentence( ),
  icon: faker.image.url( ),
  header_image_url: faker.image.url( ),
  description: faker.lorem.paragraph( ),
  project_type: "collection",
  user_ids: [faker.number.int( )],
} );

const mockNavigateToExplore = jest.fn( );
jest.mock( "sharedHooks/useNavigateToExplore", ( ) => ( {
  __esModule: true,
  default: ( ) => mockNavigateToExplore,
} ) );

const mockProjectWithDateRange = factory( "RemoteProject", {
  ...mockProject,

  rule_preferences: [
    {
      field: "d1",
      value: "2024-03-07 07:42 -06:00",
    },
    {
      field: "d2",
      value: "2024-03-14 08:41 -07:00",
    },
  ],
} );

jest.mock( "sharedHooks/useAuthenticatedQuery", ( ) => ( {
  __esModule: true,
  default: ( ) => ( {
    data: mockProject,
  } ),
} ) );

const mockMutate = jest.fn();
jest.mock( "sharedHooks/useAuthenticatedMutation", () => ( {
  __esModule: true,
  default: ( ) => ( {
    mutate: mockMutate,
  } ),
} ) );

jest.mock( "@react-navigation/native", ( ) => {
  const actualNav = jest.requireActual( "@react-navigation/native" );
  return {
    ...actualNav,
    useRoute: ( ) => ( {
      params: {
        id: mockProject.id,
      },
    } ),
    useNavigation: jest.fn( ),
  };
} );

beforeAll( async () => {
  jest.useFakeTimers( );
} );

describe( "ProjectDetails", ( ) => {
  test( "should not have accessibility errors", async ( ) => {
    const view = wrapInQueryClientContainer(
      <ProjectDetailsContainer />,
    );
    // Disabled during the update to RN 0.78
    expect( view ).toBeTruthy();
    // expect( view ).toBeAccessible();
  } );

  test( "displays project details", ( ) => {
    renderComponent( <ProjectDetailsContainer /> );

    expect( screen.getByText( mockProject.title ) ).toBeTruthy( );
    expect( screen.getByText( mockProject.description ) ).toBeTruthy( );
    expect(
      screen.getByTestId( "ProjectDetails.headerImage" ).props.source,
    ).toStrictEqual( { uri: mockProject.header_image_url } );
    expect(
      screen.getByTestId( "ProjectDetails.projectIcon" ).props.source,
    ).toStrictEqual( { uri: mockProject.icon } );
  } );

  it( "renders when project has no description", ( ) => {
    renderComponent(
      <ProjectDetails
        project={{
          ...mockProject,
          description: null,
        }}
      />,
    );
    expect( screen.getByText( mockProject.title ) ).toBeTruthy( );
  } );

  test( "should display date range if collection project has date range", async ( ) => {
    renderComponent( <ProjectDetails
      project={mockProjectWithDateRange}
    /> );
    const dateRange = await screen.findByText( "Mar 7, 2024 - Mar 14, 2024" );
    expect( dateRange ).toBeTruthy( );
  } );

  test( "should display date range if collection project has no date range", async ( ) => {
    renderComponent( <ProjectDetails
      project={mockProject}
    /> );
    const projectTypeText = await screen.findByText( /Collection Project/ );
    expect( projectTypeText ).toBeTruthy( );
  } );

  test( "should display project type if project is traditional project", async ( ) => {
    renderComponent( <ProjectDetails
      project={{
        ...mockProjectWithDateRange,
        project_type: "", // "" means "traditional"
      }}
    /> );
    const projectTypeText = await screen.findByText( /Traditional Project/ );
    expect( projectTypeText ).toBeTruthy( );
  } );

  test( "should display date range if umbrella project has date range", async ( ) => {
    renderComponent( <ProjectDetails
      project={{
        ...mockProjectWithDateRange,
        project_type: "umbrella",
      }}
    /> );
    const dateRange = await screen.findByText( "Mar 7, 2024 - Mar 14, 2024" );
    expect( dateRange ).toBeTruthy( );
  } );

  test.each( [null, "assessment"] )(
    "should show project rules if project type is %p",
    async projectType => {
      renderComponent( <ProjectDetails
        project={{
          ...mockProject,
          project_type: projectType,
          project_observation_rules: [
            { id: 1, operand_id: null, operator: "georeferenced?" },
          ],
        }}
      /> );
      expect( await screen.findByText( "PROJECT RULES" ) ).toBeVisible( );
      expect( screen.getByText( "• must be georeferenced" ) ).toBeVisible( );
    },
  );

  describe( "project admins section", ( ) => {
    test( "shows project admins for all project types", async ( ) => {
      renderComponent(
        <ProjectDetails
          project={mockProject}
        />,
      );

      expect( screen.getByText( /PROJECT ADMINS/ ) ).toBeVisible( );
      expect( screen.getByText( "admin_one" ) ).toBeVisible( );
      expect( screen.getByText( "admin_two" ) ).toBeVisible( );
    } );

    test( "hides project admins when admins is null or empty", ( ) => {
      renderComponent(
        <ProjectDetails
          project={{ ...mockProject, admins: null }}
        />,
      );
      expect( screen.queryByText( /PROJECT ADMINS/ ) ).toBeNull( );

      renderComponent(
        <ProjectDetails
          project={{ ...mockProject, admins: [] }}
        />,
      );
      expect( screen.queryByText( /PROJECT ADMINS/ ) ).toBeNull( );
    } );
  } );

  describe( "membership sheets", ( ) => {
    const actor = userEvent.setup( );
    const projectOfType = ( projectType, overrides = {} ) => ( {
      ...mockProject,
      project_type: projectType,
      membership_model: "open",
      ...overrides,
    } );

    it( "opens the traditional join sheet for an assessment project", async ( ) => {
      renderComponent(
        <ProjectDetails
          project={projectOfType( "assessment", { current_user_is_member: false } )}
        />,
      );

      await actor.press( screen.getByText( "JOIN" ) );

      expect( await screen.findByTestId( "JoinSheet" ) ).toBeVisible( );
    } );

    it( "opens the simple join confirmation for a collection project", async ( ) => {
      renderComponent(
        <ProjectDetails
          project={projectOfType( "collection", { current_user_is_member: false } )}
        />,
      );

      await actor.press( screen.getByText( "JOIN" ) );

      expect( await screen.findByText( "JOIN PROJECT?" ) ).toBeVisible( );
      expect( screen.queryByTestId( "JoinSheet" ) ).toBeNull( );
    } );

    it( "opens the traditional leave sheet for an assessment project", async ( ) => {
      renderComponent(
        <ProjectDetails
          project={projectOfType( "assessment", { current_user_is_member: true } )}
        />,
      );

      await actor.press( screen.getByText( "LEAVE PROJECT" ) );

      expect( await screen.findByTestId( "LeaveSheet" ) ).toBeVisible( );
    } );
  } );

  describe( "explore entry points", ( ) => {
    const actor = userEvent.setup( );
    const lastOptions = ( ) => mockNavigateToExplore.mock.calls.at( -1 )[0];

    beforeEach( ( ) => {
      mockNavigateToExplore.mockClear( );
    } );

    test( "opens the map view from the project's map section", async ( ) => {
      renderComponent( <ProjectDetails project={mockProject} /> );

      await actor.press( await screen.findByText( /VIEW IN EXPLORE/ ) );

      expect( lastOptions( ).layout ).toBe( "map" );
    } );
  } );
} );
