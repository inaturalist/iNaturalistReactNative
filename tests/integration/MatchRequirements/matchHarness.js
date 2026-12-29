import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import NetInfo from "@react-native-community/netinfo";
import {
  createNavigationContainerRef,
  DefaultTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act, fireEvent, render, screen,
} from "@testing-library/react-native";
import MatchContainer from "components/Match/MatchContainer";
import INatPaperProvider from "providers/INatPaperProvider";
import React from "react";
import { Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";

import { V1_ONLY, V2_ONLY } from "./oneVersionOnly";
import V2_NOT_YET_MET from "./v2NotYetMet";

// As StartupService does: React Query pauses requests while NetInfo says offline
onlineManager.setEventListener( setOnline => NetInfo.addEventListener( state => {
  setOnline( !!state.isConnected );
} ) );

// Each implementation of the Match screen under test
export const IMPLEMENTATIONS = {
  v1: {
    Component: MatchContainer,
    setUp: ( ) => setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: false } ),
    // eslint-disable-next-line no-use-before-define
    read: candidates => readV1( candidates ),
    // Actions a person takes, expressed per implementation
    pressSave: actor => actor.press( screen.getByTestId( "MatchScreen.saveButton" ) ),
    pressDiscard: actor => actor.press( screen.getByTestId( "MatchScreen.discardButton" ) ),
    chooseAlternative: ( actor, taxon ) => actor.press(
      screen.getAllByTestId( `SuggestionsResult.${taxon.id}` ).at( -1 ),
    ),
    chooseGroup: ( actor, iconicTaxon ) => actor.press(
      screen.getByTestId( `IconicSuggestion.${iconicTaxon.id}` ),
    ),
    pressAddLocation: actor => actor.press(
      screen.getAllByText( "ADD LOCATION FOR BETTER IDS" ).at( 0 ),
    ),
    pressLearnMore: actor => actor.press( screen.getByText( /LEARN MORE ABOUT THIS/ ) ),
    pressEdit: actor => actor.press( screen.getByTestId( "ObsEditIcon" ) ),
    pressObservationPhoto: actor => actor.press( screen.getByTestId( "MatchScreen.ObsPhoto" ) ),
  },
  // The same container with the V2 flag on
  v2: {
    Component: MatchContainer,
    setUp: ( ) => setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: true } ),
    // eslint-disable-next-line no-use-before-define
    read: candidates => readV2( candidates ),
    pressSave: actor => actor.press( screen.getByTestId( "MatchScreen.saveButton" ) ),
    pressDiscard: actor => actor.press( screen.getByTestId( "MatchScreen.discardButton" ) ),
    chooseAlternative: ( actor, taxon ) => {
      // eslint-disable-next-line no-use-before-define
      expandAlternativesV2( );
      return actor.press( screen.getByTestId( `MatchV2.alternative.${taxon.id}` ) );
    },
    chooseGroup: ( actor, iconicTaxon ) => actor.press(
      screen.getByTestId( `MatchV2.iconicPicker.${iconicTaxon.id}` ),
    ),
    pressAddLocation: actor => actor.press( screen.getByTestId( "MatchV2.addLocation" ) ),
    pressLearnMore: actor => actor.press( screen.getByTestId( "MatchV2.learnMore" ) ),
    pressEdit: actor => actor.press( screen.getByTestId( "MatchV2.edit" ) ),
    pressObservationPhoto: actor => actor.press( screen.getByTestId( "MatchScreen.ObsPhoto" ) ),
  },
};

let screenUnderTest = "v1";

const listedForBoth = Object.keys( V1_ONLY )
  .filter( id => V2_ONLY[id] || V2_NOT_YET_MET[id] );
if ( listedForBoth.length > 0 ) {
  throw new Error( `Listed as V1-only and for V2: ${listedForBoth.join( ", " )}` );
}

// Each version leaves out the other's one-version scenarios
const LEFT_OUT = { v1: V2_ONLY, v2: V1_ONLY };

// Defines a test that expects V2 to fail it while its ID is listed in
// V2_NOT_YET_MET. Titles start with the scenario's ID
const scenarioFor = implementation => ( title, fn, timeout ) => {
  const id = title.split( " " )[0];
  if ( LEFT_OUT[implementation][id] ) return;
  const notYetMet = implementation === "v2" && V2_NOT_YET_MET[id];
  if ( notYetMet ) {
    it.failing( `${title} [V2 not yet: ${notYetMet}]`, fn, timeout );
  } else {
    it( title, fn, timeout );
  }
};

// Defines every scenario once per implementation. `defineScenarios` gets a
// `scenario` function to use in place of `it`, and the implementation's name
export const describeEachImplementation = defineScenarios => {
  describe.each( Object.keys( IMPLEMENTATIONS ) )( "%s", implementation => {
    beforeEach( ( ) => {
      screenUnderTest = implementation;
      IMPLEMENTATIONS[implementation].setUp( );
    } );
    afterEach( ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.MatchV2Enabled]: null } );
    } );
    defineScenarios( scenarioFor( implementation ), implementation );
  } );
};

const VERDICTS = [
  "You observed this species",
  "You observed a species in this group",
  "You likely observed this species",
  "You likely observed a species in this group",
  "You may have observed this species",
  "You may have observed a species in this group",
  "The AI is not confident. It may be one of the IDs below.",
  "The AI is not confident. Upload to ask the community.",
];

const collectTexts = el => el.children.flatMap( child => (
  typeof child === "string"
    ? [child]
    : collectTexts( child )
) );

// V1 has no test IDs on the match card, so start from the confidence
// percentage and widen until the card's taxon name is in view. Scientific
// names render in pieces ("Silphium " + "laciniatum"), so compare joined text
// and prefer the longest name to tell a species from its genus.
function readTopV1( candidates ) {
  const confidenceEl = screen.queryByText( /^\d+(\.\d+)?%$/ );
  if ( !confidenceEl ) return null;
  let node = confidenceEl;
  for ( let i = 0; i < 8 && node.parent; i += 1 ) {
    node = node.parent;
    const texts = collectTexts( node );
    const joined = texts.join( "" );
    const matches = candidates.filter( taxon => (
      texts.includes( taxon.preferred_common_name ) || joined.includes( taxon.name )
    ) );
    if ( matches.length > 0 ) {
      const best = [...matches].sort( ( a, b ) => b.name.length - a.name.length )[0];
      return {
        id: best.id,
        confidence: Number( confidenceEl.props.children.toString( ).replace( /[^\d.]/g, "" ) ),
        showsCommonName: texts.includes( best.preferred_common_name ),
      };
    }
  }
  return null;
}

// What a person can see on V1 Match, reduced to plain values so scenarios can
// compare it with what V2 shows
function readV1( candidates ) {
  const altIds = [];
  screen.queryAllByTestId( /^SuggestionsResult\.\d+$/ ).forEach( el => {
    const id = Number( el.props.testID.split( "." )[1] );
    if ( !altIds.includes( id ) ) altIds.push( id );
  } );
  let learnMore = null;
  if ( screen.queryByText( "LEARN MORE ABOUT THIS SPECIES" ) ) learnMore = "species";
  if ( screen.queryByText( "LEARN MORE ABOUT THIS GROUP" ) ) learnMore = "group";
  let alternativesHeading = null;
  if ( screen.queryByText( "It might also be" ) ) alternativesHeading = "It might also be";
  if ( screen.queryByText( "It might be one of these" ) ) {
    alternativesHeading = "It might be one of these";
  }
  return {
    crashed: !!screen.queryByTestId( "Harness.crashed" ),
    analyzing: !!screen.queryByText( "Analyzing for the best identification..." ),
    verdict: VERDICTS.find( v => screen.queryByText( v ) ) || null,
    top: readTopV1( candidates ),
    alternativesHeading,
    alternatives: altIds,
    groupPicker: !!screen.queryByText( "Do you know what group this is in?" ),
    addLocationButton: screen.queryAllByText( "ADD LOCATION FOR BETTER IDS" ).length > 0,
    learnMore,
    locationPermissionPrompt: !!screen.queryByText( "Improve suggestions by using your location" ),
    addLocationBusy: screen.queryAllByLabelText( "Edit location" ).some( el => (
      !!( el.props.accessibilityState?.disabled || el.props.disabled )
    ) ),
    map: !!screen.queryByTestId( "MapSection" ),
    photoCount: screen.queryByTestId( "photo-count" )
      ? Number( collectTexts( screen.getByTestId( "photo-count" ) ).join( "" ) )
      : null,
    mediaViewerOpen: !!screen.queryByTestId( "MediaViewer" ),
  };
}

// V2 has no verdict line, only a message when there's no ID (MOB-2017)
const V2_NO_ID_MESSAGE = "We weren’t able to ID that, but someone in the iNaturalist community "
  + "likely can. Choose your best guess below! Even a general ID like \"birds\" helps.";
// From the MOB-2072 designs
const V2_NOT_CONFIDENT_MESSAGE = "We’re not confident enough to give you an ID, but someone in the "
  + "iNaturalist community likely can.";

// V2 starts with the other matches collapsed under a species. Scenarios are
// about which ones a person can get to, so open the row before looking
function expandAlternativesV2( ) {
  const row = screen.queryByTestId( "MatchV2.otherMatchesRow" );
  if ( row && !row.props.accessibilityState?.expanded ) fireEvent.press( row );
}

function readTopV2( candidates ) {
  const taxonEl = screen.queryByTestId( /^MatchV2\.taxon\.\d+$/ );
  const confidenceEl = screen.queryByTestId( "MatchV2.confidence" );
  if ( !taxonEl || !confidenceEl ) return null;
  const id = Number( taxonEl.props.testID.split( "." )[2] );
  const commonName = candidates.find( taxon => taxon.id === id )?.preferred_common_name;
  return {
    id,
    confidence: Number( collectTexts( confidenceEl ).join( "" ).replace( /[^\d.]/g, "" ) ),
    showsCommonName: collectTexts( taxonEl ).includes( commonName ),
  };
}

// The same shape as readV1
function readV2( candidates ) {
  expandAlternativesV2( );
  let learnMore = null;
  if ( screen.queryByText( "LEARN MORE ABOUT THIS SPECIES" ) ) learnMore = "species";
  if ( screen.queryByText( "LEARN MORE ABOUT THIS GROUP" ) ) learnMore = "group";
  const headingEl = screen.queryByText( /^\d+ other possible match(es)?$/ );
  // The location row always shows; only its hint says whether it adds or changes
  const addLocationHint = screen.queryByTestId( "MatchV2.addLocation" )?.props.accessibilityHint;
  return {
    crashed: !!screen.queryByTestId( "Harness.crashed" ),
    analyzing: !!screen.queryByText( "Analyzing for the best identification..." ),
    verdict: [...VERDICTS, V2_NO_ID_MESSAGE, V2_NOT_CONFIDENT_MESSAGE]
      .find( v => screen.queryByText( v ) ) || null,
    top: readTopV2( candidates ),
    alternativesHeading: headingEl
      ? collectTexts( headingEl ).join( "" )
      : null,
    alternatives: screen.queryAllByTestId( /^MatchV2\.alternative\.\d+$/ )
      .map( el => Number( el.props.testID.split( "." )[2] ) ),
    groupPicker: screen.queryAllByTestId( /^MatchV2\.iconicPicker\.\d+$/ ).length > 0,
    addLocationButton: addLocationHint === "Adds a location to this observation.",
    learnMore,
    locationPermissionPrompt: !!screen.queryByText( "Improve suggestions by using your location" ),
    addLocationBusy: !!screen.queryByTestId( "MatchV2.yourObservation.fetchingLocation" ),
    map: !!screen.queryByTestId( "MapSection" ),
    photoCount: screen.queryByTestId( "photo-count" )
      ? Number( collectTexts( screen.getByTestId( "photo-count" ) ).join( "" ) )
      : null,
    mediaViewerOpen: !!screen.queryByTestId( "MediaViewer" ),
  };
}

const Stack = createNativeStackNavigator( );

// Every place Match can send someone, so a scenario can check where it ended
// up without rendering those screens
const DESTINATIONS = [
  "Camera",
  "TaxonDetails",
  "ObsEdit",
  "LocationPicker",
  "TabNavigator",
  "MatchTaxonSearchScreen",
];
const Destination = ( { route } ) => (
  <Text testID={`Destination.${route.name}`}>{route.name}</Text>
);

// Main has no error boundary around screens, so a render error here would
// take down the whole app. Catch it so a scenario can record that it happened.
class CrashBoundary extends React.Component {
  constructor( props ) {
    super( props );
    this.state = { error: null };
  }

  static getDerivedStateFromError( error ) {
    return { error };
  }

  render( ) {
    const { error } = this.state;
    const { children } = this.props;
    if ( error ) return <Text testID="Harness.crashed">{error.message}</Text>;
    return children;
  }
}

const SCREENS = Object.fromEntries( Object.entries( IMPLEMENTATIONS ).map(
  ( [key, { Component }] ) => [key, ( ) => (
    <CrashBoundary>
      <Component />
    </CrashBoundary>
  )],
) );

// `from` puts a screen under Match, as when arriving from the camera.
// `screens` swaps a destination stub for a real screen, or adds a screen
// Match itself never goes to, so a scenario can follow a longer journey.
export const renderMatch = ( { from, screens = {} } = {} ) => {
  const navigationRef = createNavigationContainerRef( );
  // A fresh client per render so a cached CV response from another scenario
  // can't leak in
  const queryClient = new QueryClient( {
    defaultOptions: { queries: { gcTime: Infinity } },
  } );
  const Component = SCREENS[screenUnderTest];
  render(
    <QueryClientProvider client={queryClient}>
      <INatPaperProvider>
        <GestureHandlerRootView className="flex-1">
          <BottomSheetModalProvider>
            <NavigationContainer
              ref={navigationRef}
              initialState={from
                ? { index: 1, routes: [{ name: from }, { name: "Match" }] }
                : undefined}
              theme={{
                ...DefaultTheme,
                fonts: { regular: { fontFamily: "System", fontWeight: "normal" } },
              }}
            >
              <Stack.Navigator>
                <Stack.Screen name="Match" component={Component} />
                {DESTINATIONS.map( name => (
                  <Stack.Screen
                    key={name}
                    name={name}
                    component={screens[name] || Destination}
                  />
                ) )}
                {Object.keys( screens )
                  .filter( name => !DESTINATIONS.includes( name ) )
                  .map( name => (
                    <Stack.Screen key={name} name={name} component={screens[name]} />
                  ) )}
              </Stack.Navigator>
            </NavigationContainer>
          </BottomSheetModalProvider>
        </GestureHandlerRootView>
      </INatPaperProvider>
    </QueryClientProvider>,
  );
  const impl = IMPLEMENTATIONS[screenUnderTest];
  return {
    impl,
    currentRoute: ( ) => navigationRef.getCurrentRoute( ),
    // Names of the screens in the stack, bottom first
    stack: ( ) => navigationRef.getRootState( )?.routes.map( route => route.name ),
    goBack: ( ) => act( ( ) => navigationRef.goBack( ) ),
  };
};
