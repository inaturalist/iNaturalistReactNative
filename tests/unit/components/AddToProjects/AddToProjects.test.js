import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  act,
  fireEvent,
  screen, userEvent, waitFor, within,
} from "@testing-library/react-native";
import AddToProjects from "components/AddToProjects/AddToProjects";
import glyphmap from "components/SharedComponents/INatIcon/glyphmap.json";
import React from "react";
import Observation from "realmModels/Observation";
import Taxon from "realmModels/Taxon";
import useStore from "stores/useStore";
import factory from "tests/factory";
import { renderComponent } from "tests/helpers/render";

const actor = userEvent.setup( );

const iconGlyph = name => String.fromCharCode( glyphmap[name] );

const initialStoreState = useStore.getState( );

const mockProjects = [
  factory( "LocalProject" ),
  factory( "LocalProject" ),
];

// Leaving the chooser depends on how the navigator removes screens
jest.unmock( "@react-navigation/native" );

jest.mock( "providers/contexts", () => {
  const originalModule = jest.requireActual( "providers/contexts" );
  return {
    __esModule: true,
    ...originalModule,
    RealmContext: {
      ...originalModule.RealmContext,
      useRealm: () => global.realm,
      useQuery: ( ) => mockProjects,
    },
  };
} );

const Stack = createNativeStackNavigator( );
let navigation;

const PreviousScreen = ( { navigation: previousScreenNavigation } ) => {
  navigation = previousScreenNavigation;
  return null;
};

function renderAddToProjects( ) {
  renderComponent(
    <Stack.Navigator>
      <Stack.Screen name="Previous" component={PreviousScreen} />
      <Stack.Screen name="AddToProjects" component={AddToProjects} />
    </Stack.Navigator>,
  );
  act( ( ) => navigation.navigate( "AddToProjects" ) );
}

const goBack = ( ) => act( ( ) => navigation.goBack( ) );

const expectOnChooser = ( ) => expect( screen.getByTestId( "add-to-projects" ) ).toBeVisible( );
const expectLeftChooser = ( ) => expect( screen.queryByTestId( "add-to-projects" ) ).toBeNull( );

const selectedProjectIdsInStore = ( ) => (
  useStore.getState( ).currentObservation?.projectObservations ?? []
).filter( po => !po._pendingRemoval ).map( po => po.projectId );

beforeAll( async () => {
  useStore.setState( initialStoreState, true );
} );

beforeEach( ( ) => {
  jest.clearAllMocks( );
  useStore.setState( {
    currentObservation: {
      ...factory( "LocalObservation" ),
      observationFieldValues: [],
      projectObservations: [factory( "LocalProjectObservation", {
        projectId: mockProjects[0].id,
        _synced_at: new Date( ),
      } )],
    },
  } );
} );

describe( "AddToProjects", ( ) => {
  it( "renders section headers and collection/umbrella explainer", ( ) => {
    renderAddToProjects( );
    expect( screen.getByText( "Traditional Projects" ) ).toBeVisible( );
    expect( screen.getByText(
      "You can manually add observations to Traditional Projects you have joined.",
    ) ).toBeVisible( );
    expect( screen.getByText( "Collection & Umbrella Projects" ) ).toBeVisible( );
    expect( screen.getByText(
      // eslint-disable-next-line max-len
      "For most other projects, observations that meet project requirements will automatically be included in projects.",
    ) ).toBeVisible( );
  } );

  it( "renders joined projects", ( ) => {
    renderAddToProjects( );

    expect( screen.getByText( mockProjects[0].title ) ).toBeVisible( );
    expect( screen.getByText( mockProjects[1].title ) ).toBeVisible( );
    expect( screen.getAllByText( "Traditional Project" ).length ).toBe( 2 );
  } );

  it( "lists joined projects in title order", ( ) => {
    const titles = mockProjects.map( project => project.title );
    const untitled = factory( "LocalProject", { title: "" } );
    mockProjects.push( untitled );
    mockProjects[0].title = "Banana";
    mockProjects[1].title = "apple";
    try {
      renderAddToProjects( );

      expect(
        screen.getAllByTestId( /^AddToProjects\.project\./ ).map( row => row.props.testID ),
      ).toEqual( [
        `AddToProjects.project.${mockProjects[1].id}`,
        `AddToProjects.project.${mockProjects[0].id}`,
        `AddToProjects.project.${untitled.id}`,
      ] );
    } finally {
      mockProjects.pop( );
      mockProjects[0].title = titles[0];
      mockProjects[1].title = titles[1];
    }
  } );

  it( "renders selected projects with expanded chooser", async ( ) => {
    renderAddToProjects( );

    const projectTitle = screen.getByText( mockProjects[1].title );
    await actor.press( projectTitle );

    expect(
      within( screen.getByTestId( `AddToProjects.project.${mockProjects[1].id}` ) )
        .getByText( iconGlyph( "checkmark-circle" ) ),
    ).toBeVisible( );

    expect(
      screen.getByText( mockProjects[1].projectObservationFields[0].obsField.name ),
    ).toBeVisible();
  } );

  it( "does not show status banner when a selected project has only optional fields", async ( ) => {
    renderAddToProjects( );

    await actor.press( screen.getByText( mockProjects[1].title ) );

    expect(
      screen.getByText( mockProjects[1].projectObservationFields[0].obsField.name ),
    ).toBeVisible( );
    expect(
      screen.queryByText( "All required fields have been filled" ),
    ).toBeNull( );
    expect(
      screen.queryByText( "To add to this project, all required fields must be filled" ),
    ).toBeNull( );
  } );

  describe( "when the observation is new", ( ) => {
    beforeEach( async ( ) => {
      useStore.setState( { currentObservation: await Observation.new( ) } );
    } );

    it( "selects a project with fields without crashing", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );

      expect(
        screen.getByText( mockProjects[1].projectObservationFields[0].obsField.name ),
      ).toBeVisible( );
    } );
  } );

  describe( "when a selected project has fields out of position order", ( ) => {
    const originalFields = mockProjects[0].projectObservationFields;
    const unsortedFields = [
      factory( "LocalProjectObservationField", {
        position: 2,
        obsField: factory( "LocalObservationField", { name: "Field C" } ),
      } ),
      factory( "LocalProjectObservationField", {
        position: 0,
        obsField: factory( "LocalObservationField", { name: "Field A" } ),
      } ),
      factory( "LocalProjectObservationField", {
        position: 1,
        obsField: factory( "LocalObservationField", { name: "Field B" } ),
      } ),
    ];

    beforeAll( ( ) => {
      mockProjects[0].projectObservationFields = unsortedFields;
    } );

    afterAll( ( ) => {
      mockProjects[0].projectObservationFields = originalFields;
    } );

    it( "renders fields sorted by position", ( ) => {
      renderAddToProjects( );

      const fieldNames = screen.getAllByText( /Field [ABC]/ ).map(
        node => node.props.children,
      );
      expect( fieldNames ).toEqual( ["Field A", "Field B", "Field C"] );
    } );
  } );

  it( "renders existing project observations as checked", ( ) => {
    renderAddToProjects( );

    expect(
      screen.getByTestId( `AddToProjects.project.${mockProjects[0].id}` ).props.accessibilityState
        ?.checked,
    ).toBe( true );
    expect(
      screen.getByTestId( `AddToProjects.project.${mockProjects[1].id}` ).props.accessibilityState
        ?.checked,
    ).toBe( false );
  } );

  it( "disables SAVE when project selection is unchanged", ( ) => {
    renderAddToProjects( );

    expect( screen.getByText( "SAVE" ) ).toBeDisabled( );
  } );

  it( "enables SAVE after project selection changes", async ( ) => {
    renderAddToProjects( );

    await actor.press( screen.getByText( mockProjects[0].title ) );

    expect( screen.getByText( "SAVE" ) ).not.toBeDisabled( );
  } );

  describe( "when an already selected project has a field value", ( ) => {
    const editFieldValue = async ( ) => {
      const { obsField } = mockProjects[0].projectObservationFields[0];
      await actor.press( screen.getByText( "original-value" ) );
      fireEvent(
        await screen.findByTestId( "ReactNativePicker" ),
        "onValueChange",
        obsField.allowedValues[1],
      );
      fireEvent.press( screen.getByText( "CONFIRM" ) );
      return obsField;
    };

    beforeEach( ( ) => {
      const { obsField } = mockProjects[0].projectObservationFields[0];
      useStore.setState( {
        currentObservation: {
          ...factory( "LocalObservation", { _synced_at: new Date( ) } ),
          observationFieldValues: [factory( "LocalObservationFieldValue", {
            obsFieldId: obsField.id,
            value: "original-value",
            _synced_at: new Date( ),
          } )],
          projectObservations: [factory( "LocalProjectObservation", {
            projectId: mockProjects[0].id,
            _synced_at: new Date( ),
          } )],
        },
      } );
    } );

    it( "enables SAVE after the field value is edited", async ( ) => {
      renderAddToProjects( );
      expect( screen.getByTestId( "AddToProjects.saveButton" ) ).toBeDisabled( );

      await editFieldValue( );

      expect( screen.getByTestId( "AddToProjects.saveButton" ) ).not.toBeDisabled( );
    } );

    it( "keeps the edited field value and navigates back on SAVE", async ( ) => {
      renderAddToProjects( );

      const obsField = await editFieldValue( );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

      expect( useStore.getState( ).currentObservation?.observationFieldValues ).toEqual( [
        expect.objectContaining( {
          obsFieldId: obsField.id,
          value: obsField.allowedValues[1],
        } ),
      ] );
      expect(
        useStore.getState( ).currentObservation?.projectObservations?.map( po => po.projectId ),
      ).toEqual( [mockProjects[0].id] );
      expectLeftChooser( );
    } );
  } );

  it( "persists project selection to Zustand and navigates back on SAVE", async ( ) => {
    renderAddToProjects( );

    // select 1
    await actor.press( screen.getByText( mockProjects[1].title ) );
    await actor.press( screen.getByText( "SAVE" ) );

    expect(
      useStore.getState( ).currentObservation?.projectObservations?.map( po => po.projectId ),
    ).toEqual( [
      mockProjects[0].id,
      mockProjects[1].id,
    ] );
    expect( useStore.getState( ).unsavedChanges ).toBe( true );
    expectLeftChooser( );
  } );

  describe( "when leaving with back instead of SAVE", ( ) => {
    it( "persists a valid selection change", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );
      goBack( );

      expectLeftChooser( );
      expect( selectedProjectIdsInStore( ) ).toEqual( [mockProjects[0].id, mockProjects[1].id] );
      expect( useStore.getState( ).unsavedChanges ).toBe( true );
    } );

    it( "does not mark the observation as changed when nothing changed", ( ) => {
      useStore.setState( { unsavedChanges: false } );
      renderAddToProjects( );

      goBack( );

      expectLeftChooser( );
      expect( useStore.getState( ).unsavedChanges ).toBe( false );
    } );

    it( "leaves another observation alone if it replaced the one being edited", async ( ) => {
      renderAddToProjects( );
      await actor.press( screen.getByText( mockProjects[1].title ) );

      const sharedObservation = { ...factory( "LocalObservation" ), projectObservations: [] };
      act( ( ) => {
        useStore.setState( { currentObservation: sharedObservation } );
        navigation.goBack( );
      } );

      expectLeftChooser( );
      expect( useStore.getState( ).currentObservation ).toBe( sharedObservation );
    } );
  } );

  it( "soft-deletes synced project observations when deselected", async ( ) => {
    renderAddToProjects();

    // deselect 0
    await actor.press( screen.getByText( mockProjects[0].title ) );
    await actor.press( screen.getByText( "SAVE" ) );

    expect( useStore.getState().currentObservation?.projectObservations ).toEqual(
      [expect.objectContaining( {
        projectId: mockProjects[0].id,
        _pendingRemoval: true,
      } )],
    );
    expectLeftChooser( );
  } );

  it( "soft-deletes only the deselected synced project observation", async ( ) => {
    useStore.setState( {
      currentObservation: {
        ...factory( "LocalObservation" ),
        observationFieldValues: [],
        projectObservations: [
          factory( "LocalProjectObservation", {
            projectId: mockProjects[0].id,
            uuid: "po-0-uuid",
            _synced_at: new Date( ),
          } ),
          factory( "LocalProjectObservation", {
            projectId: mockProjects[1].id,
            uuid: "po-1-uuid",
            _synced_at: new Date( ),
          } ),
        ],
      },
    } );

    renderAddToProjects( );

    await actor.press( screen.getByText( mockProjects[0].title ) );
    await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

    const savedProjectObservations = useStore.getState( )
      .currentObservation?.projectObservations;

    expect( savedProjectObservations ).toEqual( expect.arrayContaining( [
      expect.objectContaining( {
        projectId: mockProjects[0].id,
        uuid: "po-0-uuid",
        _pendingRemoval: true,
      } ),
      expect.objectContaining( {
        projectId: mockProjects[1].id,
        uuid: "po-1-uuid",
      } ),
    ] ) );
    expect( savedProjectObservations ).toHaveLength( 2 );
    expect(
      savedProjectObservations?.find( po => po.projectId === mockProjects[1].id )?._pendingRemoval,
    ).toBeUndefined( );
    expectLeftChooser( );
  } );

  describe( "when a selected project has membership rules", ( ) => {
    const rulesProject = mockProjects[1];
    const originalFields = rulesProject.projectObservationFields;
    const realmRule = ( operator, overrides = {} ) => ( {
      id: Math.floor( Math.random( ) * 1_000_000 ),
      operator,
      ...overrides,
    } );
    const ruleRow = operator => screen.getByTestId(
      `ProjectRuleRow.${rulesProject.id}.${operator}`,
    );

    beforeAll( ( ) => {
      rulesProject.projectObservationFields = [];
      rulesProject.project_observation_rules = [
        realmRule( "identified?" ),
        realmRule( "wild?" ),
        realmRule( "observed_in_place?" ),
        realmRule( "in_taxon?", { operand_id: 4789 } ),
      ];
      const sanderlingTaxon = Taxon.forUpdate( Taxon.mapApiToRealm( {
        ancestor_ids: [48460, 1, 3, 4789],
        id: 4789,
        is_active: true,
        name: "Calidris alba",
        preferred_common_name: "Sanderling",
        rank: "species",
        rank_level: 10,
      } ) );
      global.realm.write( ( ) => {
        global.realm.create( "Taxon", sanderlingTaxon, "modified" );
      } );
    } );

    beforeEach( ( ) => {
      useStore.setState( {
        currentObservation: {
          ...useStore.getState( ).currentObservation,
          latitude: 37.7,
          longitude: -122.4,
        },
      } );
    } );

    afterAll( ( ) => {
      rulesProject.projectObservationFields = originalFields;
      rulesProject.project_observation_rules = [];
    } );

    it( "expands a project that only has rules", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );

      expect( screen.getByText( "Identification" ) ).toBeVisible( );
      expect( screen.getByText( "Wild" ) ).toBeVisible( );
      expect( screen.getByText( "Specific location" ) ).toBeVisible( );
      expect( screen.getByText( "Specific identification" ) ).toBeVisible( );
      expect(
        screen.getByText( "To add to this project, all required fields must be filled" ),
      ).toBeVisible( );
    } );

    it( "shows pass and fail icons for rules checked on the device", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );

      expect( within( ruleRow( "identified?" ) ).getByText( iconGlyph( "triangle-exclamation" ) ) )
        .toBeVisible( );
      expect( within( ruleRow( "wild?" ) ).getByText( iconGlyph( "checkmark-circle" ) ) )
        .toBeVisible( );
    } );

    it( "shows requirement sentences under rule rows for pass, fail, and unknown", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );

      expect(
        within( ruleRow( "identified?" ) ).getByText(
          "This observation must have an identification.",
        ),
      ).toBeVisible( );
      expect(
        within( ruleRow( "wild?" ) ).getByText( "This observation must be marked wild." ),
      ).toBeVisible( );
      const placeRow = within( ruleRow( "observed_in_place?" ) );
      expect(
        placeRow.getByText(
          // eslint-disable-next-line max-len
          "This observation must be in a specific location specified by the project. Please check the project page for details.",
        ),
      ).toBeVisible();
      const taxonRow = within( ruleRow( "in_taxon?" ) );
      expect(
        taxonRow.getByText(
          "This observation must have an identification in the following taxon:",
        ),
      ).toBeVisible( );
      expect( taxonRow.getByText( "Sanderling" ) ).toBeVisible( );
    } );

    it( "shows no icon for rules only the server can check", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );

      const placeRow = within( ruleRow( "observed_in_place?" ) );
      expect( placeRow.getByText( "Required" ) ).toBeVisible( );
      expect( placeRow.queryByText( iconGlyph( "triangle-exclamation" ) ) ).toBeNull( );
      expect( placeRow.queryByText( iconGlyph( "checkmark-circle" ) ) ).toBeNull( );
    } );

    it( "lists the rule taxa without making them pressable", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );

      const taxonRow = within( ruleRow( "in_taxon?" ) );
      expect( taxonRow.getByText( "Sanderling" ) ).toBeVisible( );
      expect( taxonRow.queryByRole( "button" ) ).toBeNull( );
    } );

    it( "shows Missing info sheet when SAVE is pressed with a failing rule", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

      await waitFor( ( ) => {
        expect( screen.getByTestId( "MissingInfoSheet" ) ).toBeVisible( );
      } );
      expectOnChooser( );
    } );

    it( "saves when device-checked rules pass and a server-only rule is unknown", async ( ) => {
      useStore.setState( {
        currentObservation: {
          ...useStore.getState( ).currentObservation,
          taxon: { ancestor_ids: [48460, 1, 3, 4789], id: 4789 },
        },
      } );
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );

      expect(
        screen.getByText( "All required fields have been filled" ),
      ).toBeVisible( );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

      expect(
        useStore.getState( ).currentObservation?.projectObservations?.map( po => po.projectId ),
      ).toEqual( [mockProjects[0].id, rulesProject.id] );
      expectLeftChooser( );
    } );

    it( "drops the project with a failing rule when LEAVE is pressed", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( rulesProject.title ) );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );
      await waitFor( ( ) => {
        expect( screen.getByTestId( "MissingInfoSheet" ) ).toBeVisible( );
      } );
      await actor.press( screen.getByText( "LEAVE" ) );

      expect(
        useStore.getState( ).currentObservation?.projectObservations?.map( po => po.projectId ),
      ).toEqual( [mockProjects[0].id] );
      await waitFor( ( ) => {
        expectLeftChooser( );
      } );
    } );
  } );

  describe( "when a selected project has a required field", ( ) => {
    beforeAll( ( ) => {
      mockProjects[1].projectObservationFields[0].required = true;
    } );

    afterAll( ( ) => {
      mockProjects.forEach( project => {
        project.projectObservationFields.forEach( pof => {
          pof.required = false;
        } );
      } );
    } );

    it( "shows a pencil icon on the project row", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );

      expect(
        within( screen.getByTestId( `AddToProjects.project.${mockProjects[1].id}` ) )
          .getByText( iconGlyph( "circle-dots-pencil" ) ),
      ).toBeVisible( );
    } );

    it( "shows the incomplete required-fields banner when a required field is empty", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );

      expect(
        screen.getByText( "To add to this project, all required fields must be filled" ),
      ).toBeVisible( );
    } );

    it( "shows completed required-fields banner when all required fields are filled", async ( ) => {
      const requiredObsFieldId = mockProjects[1].projectObservationFields[0].obsField.id;
      useStore.setState( {
        currentObservation: {
          ...factory( "LocalObservation" ),
          observationFieldValues: [
            factory( "LocalObservationFieldValue", {
              obsFieldId: requiredObsFieldId,
              value: "completed-value",
            } ),
          ],
          projectObservations: [factory( "LocalProjectObservation", {
            projectId: mockProjects[0].id,
            _synced_at: new Date( ),
          } )],
        },
      } );

      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );

      expect(
        screen.getByText( "All required fields have been filled" ),
      ).toBeVisible( );
    } );

    it( "shows Missing info sheet when SAVE is pressed with an empty required field", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );

      expect( screen.getByTestId( "AddToProjects.saveButton" ) ).not.toBeDisabled( );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

      await waitFor( ( ) => {
        expect( screen.getByTestId( "MissingInfoSheet" ) ).toBeVisible( );
      } );
      expectOnChooser( );
    } );

    it( "persists PO and required OFV to Zustand on SAVE after selecting a value", async ( ) => {
      const requiredObsField = mockProjects[1].projectObservationFields[0].obsField;
      const requiredObsFieldId = requiredObsField.id;
      const selectedValue = requiredObsField.allowedValues[1];

      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );
      const projectOneIndex = screen.getAllByTestId( /^AddToProjects\.project\./ )
        .findIndex( row => row.props.testID === `AddToProjects.project.${mockProjects[1].id}` );
      await actor.press( screen.getAllByText( "Select a response" )[projectOneIndex] );

      const picker = await screen.findByTestId( "ReactNativePicker" );
      fireEvent( picker, "onValueChange", selectedValue );
      fireEvent.press( screen.getByText( "CONFIRM" ) );

      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );

      expect(
        useStore.getState( ).currentObservation?.projectObservations?.map( po => po.projectId ),
      ).toEqual( [
        mockProjects[0].id,
        mockProjects[1].id,
      ] );
      expect( useStore.getState( ).currentObservation?.observationFieldValues ).toEqual(
        expect.arrayContaining( [
          expect.objectContaining( {
            obsFieldId: requiredObsFieldId,
            value: selectedValue,
          } ),
        ] ),
      );
      expect( useStore.getState( ).unsavedChanges ).toBe( true );
      expectLeftChooser( );
      expect( screen.queryByTestId( "MissingInfoSheet" ) ).toBeNull( );
    } );

    it( "shows Missing info sheet on back and stays until LEAVE is pressed", async ( ) => {
      renderAddToProjects( );
      await actor.press( screen.getByText( mockProjects[1].title ) );

      goBack( );
      expect( await screen.findByTestId( "MissingInfoSheet" ) ).toBeVisible( );
      expectOnChooser( );
      expect( selectedProjectIdsInStore( ) ).toEqual( [mockProjects[0].id] );

      await actor.press( screen.getByText( "KEEP EDITING" ) );
      expect( screen.queryByTestId( "MissingInfoSheet" ) ).toBeNull( );
      expectOnChooser( );

      goBack( );
      await actor.press( await screen.findByText( "LEAVE" ) );
      expectLeftChooser( );
      expect( selectedProjectIdsInStore( ) ).toEqual( [mockProjects[0].id] );
    } );

    it( "does not block leaving if another observation replaced the one edited", async ( ) => {
      renderAddToProjects( );
      await actor.press( screen.getByText( mockProjects[1].title ) );

      const sharedObservation = { ...factory( "LocalObservation" ), projectObservations: [] };
      act( ( ) => {
        useStore.setState( { currentObservation: sharedObservation } );
        navigation.goBack( );
      } );

      expectLeftChooser( );
      expect( useStore.getState( ).currentObservation ).toBe( sharedObservation );
    } );

    it( "keeps editing when Missing info sheet is dismissed", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );
      await actor.press( screen.getByText( "KEEP EDITING" ) );

      await waitFor( ( ) => {
        expect( screen.queryByTestId( "MissingInfoSheet" ) ).toBeNull( );
      } );
      expectOnChooser( );
    } );

    it( "persists only completed projects when LEAVE is pressed", async ( ) => {
      const sharedObsFieldId = mockProjects[0].projectObservationFields[0].obsField.id;
      // Start with the first project's input completed and saved
      useStore.setState( {
        currentObservation: {
          ...factory( "LocalObservation" ),
          observationFieldValues: [
            factory( "LocalObservationFieldValue", {
              obsFieldId: sharedObsFieldId,
              value: "completed-value",
            } ),
          ],
          projectObservations: [factory( "LocalProjectObservation", {
            projectId: mockProjects[0].id,
            _synced_at: new Date( ),
          } )],
        },
      } );

      renderAddToProjects( );

      // Select the second project but do not complete it
      await actor.press( screen.getByText( mockProjects[1].title ) );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );
      await waitFor( ( ) => {
        expect( screen.getByTestId( "MissingInfoSheet" ) ).toBeVisible( );
      } );
      await actor.press( screen.getByText( "LEAVE" ) );

      // Expect only the previous state, no additions
      expect(
        useStore.getState( ).currentObservation?.projectObservations?.map( po => po.projectId ),
      ).toEqual( [mockProjects[0].id] );
      expect( useStore.getState( ).currentObservation?.observationFieldValues ).toEqual( [
        expect.objectContaining( {
          obsFieldId: sharedObsFieldId,
          value: "completed-value",
        } ),
      ] );
      await waitFor( ( ) => {
        expectLeftChooser( );
      } );
    } );

    it( "navigates back when LEAVE is pressed from SAVE with incomplete selections", async ( ) => {
      renderAddToProjects( );

      await actor.press( screen.getByText( mockProjects[1].title ) );
      await actor.press( screen.getByTestId( "AddToProjects.saveButton" ) );
      await waitFor( ( ) => {
        expect( screen.getByTestId( "MissingInfoSheet" ) ).toBeVisible( );
      } );
      await actor.press( screen.getByText( "LEAVE" ) );

      await waitFor( ( ) => {
        expectLeftChooser( );
      } );
    } );
  } );
} );
