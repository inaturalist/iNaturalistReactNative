import { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  logEvent, setAnalyticsCollectionEnabled, setUserProperties,
} from "@react-native-firebase/analytics";
import { NavigationContainerRefContext } from "@react-navigation/native";
import {
  act, fireEvent, screen, userEvent, waitFor, within,
} from "@testing-library/react-native";
import {
  authenticateUser,
  emailAvailable,
  isCurrentUser,
  registerUser,
} from "components/LoginSignUp/AuthenticationService";
import { signInWithGoogle } from "components/LoginSignUp/loginFormHelpers";
import initI18next from "i18n/initI18next";
import i18next from "i18next";
import inatjs from "inaturalistjs";
import RootStackNavigator from "navigation/RootStackNavigator";
import React, { useContext } from "react";
import { Alert, BackHandler, Image } from "react-native";
import { requestMultiple, RESULTS } from "react-native-permissions";
import Observation from "realmModels/Observation";
import { store as analyticsStore } from "sharedHelpers/analyticsState";
import { LOCATION_PERMISSIONS } from "sharedHelpers/permissions";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";
import factory from "tests/factory";
import { renderApp, renderAppWithComponent } from "tests/helpers/render";
import setStoreStateFeatureFlags from "tests/helpers/setStoreStateFeatureFlags";
import { signIn, signOut } from "tests/helpers/user";

// We're explicitly testing navigation here so we want react-navigation
// working normally
jest.unmock( "@react-navigation/native" );

// Shared across every caller, like the real MMKV-backed hooks, so the root
// navigator sees the onboarding steps set them
const mockOnboarding = { shown: false, v2Shown: false, listeners: new Set( ) };
jest.mock( "sharedHelpers/installData", ( ) => {
  const actual = jest.requireActual( "sharedHelpers/installData" );
  const { useCallback, useEffect, useState } = jest.requireActual( "react" );
  // Not named use*, so the React Compiler leaves it alone: its output
  // references a helper jest.mock factories aren't allowed to touch
  const mockBooleanHook = key => ( ) => {
    const [value, setValue] = useState( mockOnboarding[key] );
    useEffect( ( ) => {
      const listener = ( ) => setValue( mockOnboarding[key] );
      mockOnboarding.listeners.add( listener );
      listener( );
      return ( ) => { mockOnboarding.listeners.delete( listener ); };
    }, [] );
    const setMockBoolean = useCallback( newValue => {
      mockOnboarding[key] = newValue;
      mockOnboarding.listeners.forEach( listener => listener( ) );
    }, [] );
    return [value, setMockBoolean];
  };
  return {
    ...actual,
    useOnboardingShown: mockBooleanHook( "shown" ),
    useOnboardingV2Shown: mockBooleanHook( "v2Shown" ),
    getInstallID: jest.fn( ( ) => "fake-installation-id" ),
    getEnvironmentOverride: jest.fn( ( ) => undefined ),
    setEnvironmentOverride: jest.fn( ( ) => { } ),
  };
} );

jest.mock( "components/LoginSignUp/AuthenticationService", ( ) => ( {
  ...jest.requireActual( "components/LoginSignUp/AuthenticationService" ),
  emailAvailable: jest.fn( ( ) => Promise.resolve( true ) ),
  registerUser: jest.fn( ( ) => Promise.resolve( null ) ),
  authenticateUser: jest.fn( ( ) => Promise.resolve( { success: true } ) ),
  resetPassword: jest.fn( ( ) => Promise.resolve( ) ),
} ) );

// Stands in for the Apple and Google sheets and the iNat sign-in behind them
jest.mock( "components/LoginSignUp/loginFormHelpers", ( ) => ( {
  signInWithApple: jest.fn( ),
  signInWithGoogle: jest.fn( ),
} ) );

// userEvent holds every press for RN's 130ms minimum press duration, so fake
// timers let presses advance the clock instead of sleeping. They're enabled
// per test because initI18next in beforeAll waits on a real timer.
const actor = userEvent.setup( { advanceTimers: jest.advanceTimersByTime } );

const closeCarousel = async ( ) => {
  await actor.press( await screen.findByLabelText( i18next.t( "Close" ) ) );
};

describe( "Onboarding", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( );
    jest.spyOn( Image, "prefetch" ).mockResolvedValue( true );
  } );

  beforeEach( ( ) => {
    jest.useFakeTimers( );
    mockOnboarding.shown = false;
    mockOnboarding.v2Shown = false;
    analyticsStore.clearAll( );
    logEvent.mockClear( );
  } );

  afterEach( ( ) => {
    jest.useRealTimers( );
  } );

  it( "shows the login screen after the carousel is closed", async ( ) => {
    renderApp( );
    await closeCarousel( );
    expect( await screen.findByTestId( "Login.email" ) ).toBeVisible( );
    expect( screen.queryByTestId( "OnboardingCarousel" ) ).toBeNull( );
    expect( mockOnboarding.shown ).toBe( true );
  } );

  it( "shows my observations after closing the login screen", async ( ) => {
    renderApp( );
    await closeCarousel( );
    await screen.findByTestId( "Login.email" );
    await actor.press( screen.getByLabelText( i18next.t( "Close" ) ) );
    expect(
      await screen.findByText( i18next.t( "Use-iNaturalist-to-identify-any-living-thing" ) ),
    ).toBeVisible( );
    expect( screen.queryByTestId( "OnboardingCarousel" ) ).toBeNull( );
  } );

  const signUpFromLoginAfterCarousel = async ( ) => {
    renderApp( );
    await closeCarousel( );
    await screen.findByTestId( "Login.email" );
    await actor.press( screen.getByText( /Sign up/ ) );
    await actor.type( await screen.findByTestId( "Signup.email" ), "new@example.com" );
    await actor.press( screen.getByTestId( "Signup.signupButton" ) );
    await actor.type( await screen.findByTestId( "Signup.username" ), "newuser" );
    await actor.type( screen.getByTestId( "Signup.password" ), "a-good-password" );
    await actor.press( screen.getByLabelText( i18next.t( "I-agree-to-the-Terms-of-Use" ) ) );
    await actor.press( screen.getByTestId( "SignUpConfirmationForm.signupButton" ) );
    return screen.findByText( i18next.t( "Use-iNaturalist-to-identify-any-living-thing" ) );
  };

  it( "shows my observations after signing up from the login screen", async ( ) => {
    expect( await signUpFromLoginAfterCarousel( ) ).toBeVisible( );
  } );

  it( "logs an email sign_up after signing up from Login", async ( ) => {
    await signUpFromLoginAfterCarousel( );
    expect( logEvent.mock.calls.map( ( [, eventName, params] ) => [eventName, params] ) )
      .toEqual( [["sign_up", { method: "email" }]] );
  } );
  it( "doesn't show onboarding again to a signed-out user who finished it", async ( ) => {
    mockOnboarding.shown = true;
    renderApp( );
    expect(
      await screen.findByText( i18next.t( "Use-iNaturalist-to-identify-any-living-thing" ) ),
    ).toBeVisible( );
    expect( screen.queryByTestId( "OnboardingCarousel" ) ).toBeNull( );
  } );
} );

describe( "Onboarding with OnboardingV2Enabled", ( ) => {
  // [step, shows progress bar, has a close button]
  const STEPS_IN_ORDER = [
    ["welcome", false, false],
    ["obs_story", true, true],
    ["community_id", true, true],
    ["research_grade", true, true],
    ["impact", true, true],
    ["signup_email", false, true],
    ["signup_credentials", false, true],
    ["location_explainer", true, false],
  ];
  const STEP_IDS = STEPS_IN_ORDER.map( ( [stepId] ) => stepId );

  const enterEmail = async ( email, testID = "Onboarding.signup_email" ) => {
    const step = await screen.findByTestId( testID );
    await actor.type( within( step ).getByTestId( `${testID}.email` ), email );
  };

  const enterCredentials = async (
    username,
    password,
    testID = "Onboarding.signup_credentials",
  ) => {
    const step = await screen.findByTestId( testID );
    await actor.type( within( step ).getByTestId( `${testID}.username` ), username );
    await actor.type( within( step ).getByTestId( `${testID}.password` ), password );
  };

  const agreeToTerms = async ( testID = "Onboarding.signup_credentials" ) => {
    const step = await screen.findByTestId( testID );
    await actor.press(
      within( step ).getByLabelText(
        "I agree to the Terms of Use and Privacy Policy, and I have reviewed the Community "
        + "Guidelines (required).",
      ),
    );
  };

  const continueFrom = async stepId => {
    if ( stepId === "signup_email" ) await enterEmail( "new@example.com" );
    if ( stepId === "signup_credentials" ) {
      await enterCredentials( "newuser", "a-good-password" );
      await agreeToTerms( );
    }
    const step = await screen.findByTestId( `Onboarding.${stepId}` );
    await actor.press( within( step ).getByTestId( `Onboarding.${stepId}.next` ) );
  };

  const continueTo = async targetStepId => {
    // eslint-disable-next-line no-restricted-syntax
    for ( const stepId of STEP_IDS.slice( 0, STEP_IDS.indexOf( targetStepId ) ) ) {
      // eslint-disable-next-line no-await-in-loop
      await continueFrom( stepId );
    }
    return screen.findByTestId( `Onboarding.${targetStepId}` );
  };

  const continueToLocationStep = ( ) => continueTo( "location_explainer" );

  const openExitSheet = async stepId => {
    const step = await screen.findByTestId( `Onboarding.${stepId}` );
    await actor.press( within( step ).getByTestId( `Onboarding.${stepId}.close` ) );
    return screen.findByTestId( `Onboarding.${stepId}.exitSheet` );
  };

  const presentedSheets = ( ) => BottomSheetModal.prototype.present.mock.contexts
    .filter( sheet => sheet.presented );

  const confirmExit = async ( stepId, confirmText ) => {
    const sheet = await openExitSheet( stepId );
    await actor.press( within( sheet ).getByText( i18next.t( confirmText ) ) );
  };

  const logInFrom = async stepId => {
    const step = await screen.findByTestId( `Onboarding.${stepId}` );
    await actor.press( within( step ).getByTestId( `Onboarding.${stepId}.logIn` ) );
    return screen.findByTestId( "Login.email" );
  };

  const logIn = async ( ) => {
    await actor.type( await screen.findByTestId( "Login.email" ), "someone" );
    await actor.type( screen.getByTestId( "Login.password" ), "a-good-password" );
    await actor.press( screen.getByTestId( "Login.loginButton" ) );
  };

  const closeLogin = async ( ) => {
    await screen.findByTestId( "Login.email" );
    await actor.press( screen.getByLabelText( i18next.t( "Close" ) ) );
  };

  const signUpFromLogin = async ( ) => {
    await screen.findByTestId( "Login.email" );
    await actor.press( screen.getByText( /Sign up/ ) );
  };

  const resetPasswordAndGoBackToLogin = async ( ) => {
    await screen.findByTestId( "Login.email" );
    await actor.press( screen.getByText( i18next.t( "Forgot-Password" ) ) );
    const resetButton = await screen.findByTestId( "Login.forgotPasswordButton" );
    await actor.type( screen.getByTestId( "Login.email" ), "someone@example.com" );
    await actor.press( resetButton );
    await actor.press( await screen.findByText( i18next.t( "BACK-TO-LOGIN" ) ) );
  };

  const findMyObservations = ( ) => screen.findByText(
    i18next.t( "Use-iNaturalist-to-identify-any-living-thing" ),
  );

  // Default queries skip screens covered by another stack screen, so they
  // can't see a screen left mounted underneath
  const queryMounted = testID => screen.queryByTestId( testID, { includeHiddenElements: true } );

  const renderAppWithNavigationContainer = ( ) => {
    const container = { current: null };
    const ContainerProbe = ( ) => {
      container.current = useContext( NavigationContainerRefContext );
      return null;
    };
    renderAppWithComponent(
      <>
        <ContainerProbe />
        <RootStackNavigator />
      </>,
    );
    return { navigationContainer: container };
  };

  const locationResults = status => Object.fromEntries(
    LOCATION_PERMISSIONS.map( permission => [permission, status] ),
  );

  const eventsNamed = ( ...eventNames ) => logEvent.mock.calls
    .filter( ( [, eventName] ) => eventNames.includes( eventName ) )
    .map( ( [, eventName, params] ) => [eventName, params] );

  const lastUserProperties = ( ) => setUserProperties.mock.lastCall?.[1];

  const screenViews = ( ) => eventsNamed( "onboarding_screen_view" )
    .map( ( [, params] ) => params );

  const screenView = ( screenId, position ) => ( {
    screen_id: screenId,
    position,
  } );

  // BackHandler is a no-op outside Android, so record listeners and dispatch
  // to them the way Android does: newest first, stopping at the first one
  // that handles the press. Returns false when nothing handled it, which on
  // a device means the OS closes the app.
  let addBackListener;
  const mockHardwareBack = ( ) => {
    const listeners = [];
    addBackListener = jest.spyOn( BackHandler, "addEventListener" )
      .mockImplementation( ( eventName, listener ) => {
        if ( eventName === "hardwareBackPress" ) listeners.push( listener );
        return {
          remove: ( ) => {
            const index = listeners.indexOf( listener );
            if ( index !== -1 ) listeners.splice( index, 1 );
          },
        };
      } );
    return ( ) => {
      let handled;
      act( ( ) => {
        handled = [...listeners].reverse( ).some( listener => listener( ) );
      } );
      return handled;
    };
  };

  beforeAll( async ( ) => {
    await initI18next( );
    jest.spyOn( Image, "prefetch" ).mockResolvedValue( true );
  } );

  beforeEach( ( ) => {
    jest.useFakeTimers( );
    mockOnboarding.shown = false;
    mockOnboarding.v2Shown = false;
    analyticsStore.clearAll( );
    setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: true } );
    requestMultiple.mockReset( );
    requestMultiple.mockImplementation(
      ( ) => Promise.resolve( locationResults( RESULTS.GRANTED ) ),
    );
    emailAvailable.mockClear( );
    registerUser.mockClear( );
    authenticateUser.mockClear( );
    signInWithGoogle.mockReset( );
    signInWithGoogle.mockResolvedValue( { success: true, isNewAccount: false } );
    // The mock renders every sheet and its dismiss is a no-op, but the real one
    // calls onDismiss on a presented sheet, which BottomSheet routes to
    // onPressClose, even when dismissed on unmount
    jest.spyOn( BottomSheetModal.prototype, "present" ).mockImplementation( function present( ) {
      this.presented = true;
    } );
    jest.spyOn( BottomSheetModal.prototype, "dismiss" ).mockImplementation( function dismiss( ) {
      if ( !this.presented ) return;
      this.presented = false;
      this.props.onDismiss?.( );
    } );
  } );

  afterEach( ( ) => {
    BottomSheetModal.prototype.present.mockRestore( );
    BottomSheetModal.prototype.dismiss.mockRestore( );
    jest.useRealTimers( );
    setStoreStateFeatureFlags( { } );
    addBackListener?.mockRestore( );
    addBackListener = undefined;
  } );

  it( "shows the welcome step instead of the carousel", async ( ) => {
    renderApp( );
    expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
    expect( screen.queryByTestId( "OnboardingCarousel" ) ).toBeNull( );
  } );

  it( "records a fresh install as the onboarding_v2 flow version", async ( ) => {
    setUserProperties.mockClear( );
    renderApp( );
    expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
    expect( lastUserProperties( ) ).toEqual( expect.objectContaining( {
      flow_version: "onboarding_v2",
    } ) );
  } );

  it(
    "visits each step in order (progress on education and location steps, close on demo and "
    + "sign-up steps), asks for location, then shows my observations",
    async ( ) => {
      renderApp( );
      // eslint-disable-next-line no-restricted-syntax
      for ( const [stepId, showsProgress, hasClose] of STEPS_IN_ORDER ) {
        // eslint-disable-next-line no-await-in-loop
        const step = await screen.findByTestId( `Onboarding.${stepId}` );
        if ( showsProgress ) {
          expect( within( step ).getByTestId( "Onboarding.progress" ) ).toBeVisible( );
        } else {
          expect( within( step ).queryByTestId( "Onboarding.progress" ) ).toBeNull( );
        }
        if ( hasClose ) {
          expect( within( step ).getByTestId( `Onboarding.${stepId}.close` ) ).toBeVisible( );
        } else {
          expect( within( step ).queryByTestId( `Onboarding.${stepId}.close` ) ).toBeNull( );
        }
        // eslint-disable-next-line no-await-in-loop
        await continueFrom( stepId );
      }
      expect( requestMultiple ).toHaveBeenCalledWith( LOCATION_PERMISSIONS );
      expect( await findMyObservations( ) ).toBeVisible( );
      expect( screen.queryByTestId( "Onboarding.welcome" ) ).toBeNull( );
      expect( mockOnboarding.shown ).toBe( true );
    },
  );

  it.each( [
    ["denied", ( ) => Promise.resolve( locationResults( RESULTS.DENIED ) )],
    ["not requested because of an error", ( ) => Promise.reject( new Error( "request failed" ) )],
  ] )( "shows my observations when location is %s", async ( _outcome, request ) => {
    requestMultiple.mockImplementationOnce( request );
    renderApp( );
    await continueToLocationStep( );
    await continueFrom( "location_explainer" );
    expect( await findMyObservations( ) ).toBeVisible( );
    expect( mockOnboarding.shown ).toBe( true );
  } );

  it( "can't swipe back from the location step", async ( ) => {
    const { navigationContainer } = renderAppWithNavigationContainer( );
    await continueToLocationStep( );
    expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
    expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).toBe( false );
  } );

  it( "stays on the location step when the Android back button is pressed", async ( ) => {
    const pressHardwareBack = mockHardwareBack( );
    renderApp( );
    await continueToLocationStep( );
    expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
    expect( pressHardwareBack( ) ).toBe( true );
    expect( screen.getByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
    expect( screen.queryByTestId( "Onboarding.signup_credentials" ) ).toBeNull( );
  } );

  it(
    "goes back one step at a time by swipe or back button, from impact to welcome",
    async ( ) => {
      const { navigationContainer } = renderAppWithNavigationContainer( );
      const impactIndex = STEP_IDS.indexOf( "impact" );
      // eslint-disable-next-line no-restricted-syntax
      for ( const stepId of STEP_IDS.slice( 0, impactIndex ) ) {
        // eslint-disable-next-line no-await-in-loop
        await continueFrom( stepId );
      }
      expect( await screen.findByTestId( "Onboarding.impact" ) ).toBeVisible( );

      for ( let i = impactIndex; i > 0; i -= 1 ) {
        expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).not.toBe( false );
        // Stands in for the back gesture and Android back button, which both
        // pop the step stack and can't be performed in jest
        act( ( ) => navigationContainer.current.goBack( ) );
        expect( screen.queryByTestId( `Onboarding.${STEP_IDS[i]}` ) ).toBeNull( );
        expect( screen.getByTestId( `Onboarding.${STEP_IDS[i - 1]}` ) ).toBeVisible( );
      }
    },
  );

  describe( "relaunching after signing in during onboarding", ( ) => {
    beforeEach( async ( ) => {
      await signIn( factory( "LocalUser" ) );
    } );

    afterEach( async ( ) => {
      await signOut( );
    } );

    it( "resumes at the location step, where Android back leaves the app", async ( ) => {
      const pressHardwareBack = mockHardwareBack( );
      renderApp( );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
      expect( queryMounted( "Onboarding.welcome" ) ).toBeNull( );
      expect( pressHardwareBack( ) ).toBe( false );
    } );

    it( "resumes at the location step when the flag turns on after launch", async ( ) => {
      setStoreStateFeatureFlags( { } );
      renderApp( );
      expect( await screen.findByTestId( "OnboardingCarousel" ) ).toBeVisible( );
      setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: true } );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
      expect( queryMounted( "Onboarding.welcome" ) ).toBeNull( );
    } );
  } );

  it( "logs a screen view each time a step becomes visible, including on going back", async ( ) => {
    logEvent.mockClear( );
    const { navigationContainer } = renderAppWithNavigationContainer( );
    await continueTo( "impact" );
    expect( screenViews( ) ).toEqual( [
      screenView( "welcome", 1 ),
      screenView( "obs_story", 2 ),
      screenView( "community_id", 6 ),
      screenView( "research_grade", 7 ),
      screenView( "impact", 8 ),
    ] );

    act( ( ) => navigationContainer.current.goBack( ) );
    expect( screen.getByTestId( "Onboarding.research_grade" ) ).toBeVisible( );
    expect( screenViews( ) ).toHaveLength( 6 );
    expect( screenViews( )[5] ).toEqual( screenView( "research_grade", 7 ) );
  } );

  describe( "analytics", ( ) => {
    beforeEach( ( ) => {
      logEvent.mockClear( );
      setAnalyticsCollectionEnabled.mockClear( );
    } );

    const ONBOARDING_EVENTS = [
      "onboarding_screen_view",
      "onboarding_finish",
      "onboarding_dialog_result",
      "sign_up",
      "login",
      "location_permission_result",
    ];
    const onboardingEvents = ( ) => eventsNamed( ...ONBOARDING_EVENTS );

    const leaveLocationStep = async ( ) => {
      await continueFrom( "location_explainer" );
      expect( await findMyObservations( ) ).toBeVisible( );
    };

    it(
      "logs nothing on welcome until a button agrees to the terms, then turns on collection "
      + "and logs the view",
      async ( ) => {
        renderApp( );
        await screen.findByTestId( "Onboarding.welcome" );
        expect( screenViews( ) ).toEqual( [] );
        expect( setAnalyticsCollectionEnabled ).not.toHaveBeenCalled( );

        await continueFrom( "welcome" );
        await screen.findByTestId( "Onboarding.obs_story" );
        expect( setAnalyticsCollectionEnabled ).toHaveBeenLastCalledWith( undefined, true );
        expect( screenViews( ) ).toEqual( [
          screenView( "welcome", 1 ),
          screenView( "obs_story", 2 ),
        ] );
      },
    );

    it(
      "turns on collection, logs welcome, then logs login when I already have an account",
      async ( ) => {
        renderApp( );
        await logInFrom( "welcome" );
        expect( setAnalyticsCollectionEnabled ).toHaveBeenLastCalledWith( undefined, true );
        expect( screenViews( ) ).toEqual( [screenView( "welcome", 1 )] );

        await logIn( );
        await screen.findByTestId( "Onboarding.location_explainer" );
        expect( eventsNamed( "login", "sign_up" ) ).toEqual( [
          ["login", { method: "email" }],
        ] );
      },
    );

    it(
      "logs a full run in order, from sign-up and the location prompt to an empty my "
      + "observations",
      async ( ) => {
        renderApp( );
        await continueToLocationStep( );
        await leaveLocationStep( );
        expect( onboardingEvents( ) ).toEqual( [
          ["onboarding_screen_view", screenView( "welcome", 1 )],
          ["onboarding_screen_view", screenView( "obs_story", 2 )],
          ["onboarding_screen_view", screenView( "community_id", 6 )],
          ["onboarding_screen_view", screenView( "research_grade", 7 )],
          ["onboarding_screen_view", screenView( "impact", 8 )],
          ["onboarding_screen_view", screenView( "signup_email", 9 )],
          ["onboarding_screen_view", screenView( "signup_credentials", 10 )],
          ["sign_up", { method: "email" }],
          ["onboarding_screen_view", screenView( "location_explainer", 11 )],
          ["location_permission_result", {
            status: "granted", context: "onboarding", precise: 1,
          }],
          ["onboarding_screen_view", screenView( "home_first_obs", 12 )],
          ["onboarding_finish", {
            outcome: "completed", last_screen_id: "home_first_obs",
          }],
        ] );
      },
    );

    it(
      "finishes the run as dismissed when the demo is exited, and doesn't complete it later",
      async ( ) => {
        renderApp( );
        await continueTo( "community_id" );
        await confirmExit( "community_id", "YES-EXIT" );
        await confirmExit( "signup_email", "EXIT" );
        await screen.findByTestId( "Onboarding.location_explainer" );
        await leaveLocationStep( );
        expect( eventsNamed( "onboarding_dialog_result", "onboarding_finish" ) ).toEqual( [
          ["onboarding_dialog_result", { dialog: "demo", choice: "exit" }],
          ["onboarding_finish", {
            outcome: "dismissed", last_screen_id: "community_id",
          }],
          ["onboarding_dialog_result", { dialog: "signup", choice: "exit" }],
        ] );
        expect( screenViews( ).at( -1 ) ).toEqual( screenView( "home_first_obs", 12 ) );
      },
    );

    it( "doesn't finish the run when an exit sheet is cancelled", async ( ) => {
      renderApp( );
      await continueTo( "impact" );
      const sheet = await openExitSheet( "impact" );
      await actor.press( within( sheet ).getByText( i18next.t( "CANCEL" ) ) );
      expect( eventsNamed( "onboarding_dialog_result", "onboarding_finish" ) ).toEqual( [
        ["onboarding_dialog_result", { dialog: "demo", choice: "cancel" }],
      ] );
    } );
  } );

  it( "shows an impact story photo's attribution from its copyright button", async ( ) => {
    jest.spyOn( Alert, "alert" ).mockImplementation( ( ) => undefined );
    renderApp( );
    const step = await continueTo( "impact" );
    const attribution = "(c) Pav Johnsson, some rights reserved (CC BY)";
    await actor.press( within( step ).getByLabelText( attribution ) );
    expect( Alert.alert ).toHaveBeenCalledWith( i18next.t( "Copyright" ), attribution );
    Alert.alert.mockRestore( );
  } );

  it( "logs a story view for the first story and each story the strip settles on", async ( ) => {
    logEvent.mockClear( );
    renderApp( );
    const step = await continueTo( "impact" );
    const storyViews = ( ) => logEvent.mock.calls
      .filter( ( [, eventName] ) => eventName === "impact_story_view" )
      .map( ( [, , params] ) => params.story_id );
    expect( storyViews( ) ).toEqual( ["moth_new_zealand"] );

    const strip = within( step ).getByTestId( "ImpactStoryStrip" );
    const settleOnStory = index => fireEvent( strip, "momentumScrollEnd", {
      nativeEvent: { contentOffset: { x: index * strip.props.snapToInterval, y: 0 } },
    } );
    settleOnStory( 1 );
    // Settling back on the story already showing doesn't log it again
    settleOnStory( 1 );
    settleOnStory( 3 );
    expect( storyViews( ) ).toEqual( [
      "moth_new_zealand",
      "mantis_australia",
      "newt_brigade_us",
    ] );
  } );

  describe( "exit sheets", ( ) => {
    it( "asks before exiting the demo, and cancelling stays on the step", async ( ) => {
      renderApp( );
      await continueTo( "community_id" );
      const sheet = await openExitSheet( "community_id" );
      expect(
        within( sheet ).getByText( i18next.t( "You-can-always-revisit-this-later-in-settings" ) ),
      ).toBeVisible( );
      await actor.press( within( sheet ).getByText( i18next.t( "CANCEL" ) ) );
      expect( presentedSheets( ) ).toEqual( [] );
      expect( screen.getByTestId( "Onboarding.community_id" ) ).toBeVisible( );
    } );

    it( "exits the demo to sign-up, and going back resumes the demo", async ( ) => {
      const { navigationContainer } = renderAppWithNavigationContainer( );
      await continueTo( "community_id" );
      await confirmExit( "community_id", "YES-EXIT" );
      expect( await screen.findByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
      act( ( ) => navigationContainer.current.goBack( ) );
      expect( screen.queryByTestId( "Onboarding.signup_email" ) ).toBeNull( );
      expect( screen.getByTestId( "Onboarding.community_id" ) ).toBeVisible( );
      expect( presentedSheets( ) ).toEqual( [] );
    } );

    it( "exits sign-up to the location step", async ( ) => {
      renderApp( );
      await continueTo( "signup_email" );
      const sheet = await openExitSheet( "signup_email" );
      expect( within( sheet ).getByText( i18next.t(
        "You-can-only-get-identifications-from-other-people-by-creating-an-account",
      ) ) ).toBeVisible( );
      await actor.press( within( sheet ).getByText( i18next.t( "EXIT" ) ) );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
    } );
  } );

  describe( "replaying the demo from Settings", ( ) => {
    const DEMO_STEP_IDS = ["obs_story", "community_id", "research_grade", "impact"];

    const openSettings = async ( ) => {
      await findMyObservations( );
      await actor.press( screen.getByTestId( "Menu" ) );
      await actor.press( await screen.findByLabelText( i18next.t( "SETTINGS" ) ) );
      return screen.findByText( i18next.t( "ADVANCED-SETTINGS" ) );
    };

    const startReplay = async ( ) => {
      await openSettings( );
      await actor.press( screen.getByText( i18next.t( "REPLAY-DEMO" ) ) );
      return screen.findByTestId( "Onboarding.obs_story" );
    };

    const expectBackInSettings = async ( ) => {
      expect( await screen.findByText( i18next.t( "REPLAY-DEMO" ) ) ).toBeVisible( );
      DEMO_STEP_IDS.forEach( stepId => {
        expect( queryMounted( `Onboarding.${stepId}` ) ).toBeNull( );
      } );
      expect( queryMounted( "Onboarding.signup_email" ) ).toBeNull( );
    };

    beforeEach( ( ) => {
      mockOnboarding.shown = true;
      mockOnboarding.v2Shown = true;
    } );

    it( "plays the education steps, then returns to Settings", async ( ) => {
      renderApp( );
      await startReplay( );
      // eslint-disable-next-line no-restricted-syntax
      for ( const [index, stepId] of DEMO_STEP_IDS.entries( ) ) {
        const step = screen.getByTestId( `Onboarding.${stepId}` );
        expect( step ).toBeVisible( );
        expect( within( step ).getByTestId( "Onboarding.progress" ) ).toHaveProp(
          "accessibilityValue",
          { min: 0, max: 100, now: ( index + 1 ) * 25 },
        );
        // eslint-disable-next-line no-await-in-loop
        await continueFrom( stepId );
      }
      await expectBackInSettings( );
    } );

    it( "returns to Settings when the demo is exited", async ( ) => {
      renderApp( );
      await startReplay( );
      await continueFrom( "obs_story" );
      await confirmExit( "community_id", "YES-EXIT" );
      await expectBackInSettings( );
    } );

    it( "goes back a step, then to Settings on the first step, with Android back", async ( ) => {
      const pressHardwareBack = mockHardwareBack( );
      renderApp( );
      await startReplay( );
      await continueFrom( "obs_story" );
      expect( await screen.findByTestId( "Onboarding.community_id" ) ).toBeVisible( );
      pressHardwareBack( );
      expect( screen.getByTestId( "Onboarding.obs_story" ) ).toBeVisible( );
      pressHardwareBack( );
      await expectBackInSettings( );
    } );

    it( "goes back to the menu from Settings after the replay", async ( ) => {
      const { navigationContainer } = renderAppWithNavigationContainer( );
      await startReplay( );
      await confirmExit( "obs_story", "YES-EXIT" );
      await expectBackInSettings( );
      act( ( ) => navigationContainer.current.goBack( ) );
      expect( await screen.findByTestId( "menu-header" ) ).toBeVisible( );
    } );

    it( "doesn't log screen or story views", async ( ) => {
      renderApp( );
      await openSettings( );
      logEvent.mockClear( );
      await actor.press( screen.getByText( i18next.t( "REPLAY-DEMO" ) ) );
      // eslint-disable-next-line no-restricted-syntax
      for ( const stepId of DEMO_STEP_IDS ) {
        // eslint-disable-next-line no-await-in-loop
        await continueFrom( stepId );
      }
      await expectBackInSettings( );
      const loggedEvents = logEvent.mock.calls.map( ( [, eventName] ) => eventName );
      expect( loggedEvents ).not.toContain( "onboarding_screen_view" );
      expect( loggedEvents ).not.toContain( "impact_story_view" );
    } );

    it( "doesn't log exit sheet answers or finish a run", async ( ) => {
      renderApp( );
      await openSettings( );
      logEvent.mockClear( );
      await actor.press( screen.getByText( i18next.t( "REPLAY-DEMO" ) ) );
      const sheet = await openExitSheet( "obs_story" );
      await actor.press( within( sheet ).getByText( i18next.t( "CANCEL" ) ) );
      await confirmExit( "obs_story", "YES-EXIT" );
      await expectBackInSettings( );
      expect( eventsNamed( "onboarding_dialog_result", "onboarding_finish" ) ).toEqual( [] );
    } );

    it( "isn't offered in Settings while the flag is off", async ( ) => {
      setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: false } );
      renderApp( );
      await openSettings( );
      expect( screen.queryByText( i18next.t( "REPLAY-DEMO" ) ) ).toBeNull( );
    } );
  } );

  describe( "logging in and signing up", ( ) => {
    it.each( ["welcome", "signup_email"] )(
      "returns to the %s step when Login opened there is closed",
      async stepId => {
        renderApp( );
        await continueTo( stepId );
        await logInFrom( stepId );
        await closeLogin( );
        expect( await screen.findByTestId( `Onboarding.${stepId}` ) ).toBeVisible( );
        expect( queryMounted( "Login.email" ) ).toBeNull( );
        expect( mockOnboarding.shown ).toBeFalsy( );
      },
    );

    it( "opens Learn More from welcome, and its back button returns to welcome", async ( ) => {
      renderApp( );
      const welcome = await screen.findByTestId( "Onboarding.welcome" );
      expect( within( welcome ).getByText( /By continuing, you agree/ ) ).toBeVisible( );
      await actor.press( within( welcome ).getByTestId( "Onboarding.welcome.learnMore" ) );
      expect( await screen.findByText( i18next.t( "TERMS-OF-USE" ) ) ).toBeVisible( );
      expect( queryMounted( "Login.email" ) ).toBeNull( );
      await actor.press( screen.getByTestId( "BackButton" ) );
      expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
      expect( screen.queryByText( i18next.t( "TERMS-OF-USE" ) ) ).toBeNull( );
      expect( mockOnboarding.shown ).toBeFalsy( );
    } );

    it( "shows the location step after logging in from welcome", async ( ) => {
      renderApp( );
      await logInFrom( "welcome" );
      await logIn( );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
      expect( queryMounted( "Login.email" ) ).toBeNull( );
    } );

    it( "returns to the sign-up email step via Sign up in Login opened there", async ( ) => {
      const { navigationContainer } = renderAppWithNavigationContainer( );
      await continueTo( "signup_email" );
      await logInFrom( "signup_email" );
      await signUpFromLogin( );
      expect( await screen.findByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
      expect( queryMounted( "Login.email" ) ).toBeNull( );
      expect(
        screen.getAllByTestId( "Onboarding.signup_email", { includeHiddenElements: true } ),
      ).toHaveLength( 1 );
      act( ( ) => navigationContainer.current.goBack( ) );
      expect( screen.getByTestId( "Onboarding.impact" ) ).toBeVisible( );
    } );

    it( "opens the onboarding sign-up step from Login opened on welcome", async ( ) => {
      renderApp( );
      await logInFrom( "welcome" );
      await signUpFromLogin( );
      expect( await screen.findByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
      expect( queryMounted( "Signup.email" ) ).toBeNull( );
      expect( queryMounted( "Login.email" ) ).toBeNull( );
    } );

    it(
      "shows the location step after logging in from welcome by way of a password reset",
      async ( ) => {
        renderApp( );
        await logInFrom( "welcome" );
        await resetPasswordAndGoBackToLogin( );
        await logIn( );
        expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
        expect( screen.queryByTestId( "Login.email" ) ).toBeNull( );
      },
    );

    it( "leaves Login when going back after a password reset", async ( ) => {
      const { navigationContainer } = renderAppWithNavigationContainer( );
      await logInFrom( "welcome" );
      await resetPasswordAndGoBackToLogin( );
      await screen.findByTestId( "Login.loginButton" );
      act( ( ) => navigationContainer.current.goBack( ) );
      expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
      expect( queryMounted( "Login.email" ) ).toBeNull( );
    } );

    it( "closes Login after logging in once onboarding is done", async ( ) => {
      mockOnboarding.shown = true;
      mockOnboarding.v2Shown = true;
      renderApp( );
      await findMyObservations( );
      await actor.press( screen.getByText( i18next.t( "Already-have-an-iNaturalist-account" ) ) );
      await logIn( );
      expect( await findMyObservations( ) ).toBeVisible( );
      expect( queryMounted( "Login.email" ) ).toBeNull( );
      expect( queryMounted( "Onboarding.location_explainer" ) ).toBeNull( );
    } );
  } );

  describe( "Login sign-up once onboarding is done", ( ) => {
    const openSignUpFromMyObservations = async ( ) => {
      await findMyObservations( );
      await actor.press( screen.getByText( i18next.t( "Already-have-an-iNaturalist-account" ) ) );
      await signUpFromLogin( );
      return screen.findByTestId( "SignUpEmailScreen" );
    };

    const continueToCredentialsScreen = async ( ) => {
      await openSignUpFromMyObservations( );
      await enterEmail( "new@example.com", "SignUpEmailScreen" );
      await actor.press( screen.getByTestId( "SignUpEmailScreen.next" ) );
      return screen.findByTestId( "SignUpCredentialsScreen" );
    };

    const createButton = ( ) => screen.getByTestId( "SignUpCredentialsScreen.next" );
    const backButton = ( ) => screen.getByTestId( "SignUpCredentialsScreen.back" );

    const submitCredentials = async ( ) => {
      await continueToCredentialsScreen( );
      await enterCredentials( "newuser", "a-good-password", "SignUpCredentialsScreen" );
      await agreeToTerms( "SignUpCredentialsScreen" );
      await actor.press( createButton( ) );
    };

    beforeEach( ( ) => {
      mockOnboarding.shown = true;
      mockOnboarding.v2Shown = true;
    } );

    it( "opens a sign-up email screen without onboarding's exits", async ( ) => {
      renderApp( );
      expect( await openSignUpFromMyObservations( ) ).toBeVisible( );
      expect( queryMounted( "Signup.email" ) ).toBeNull( );
      expect( queryMounted( "Onboarding.signup_email" ) ).toBeNull( );
      expect( screen.queryByTestId( "SignUpEmailScreen.close" ) ).toBeNull( );
      expect( screen.queryByText( /Already have an account/ ) ).toBeNull( );
    } );

    describe( "signing in with Google from the email screen", ( ) => {
      beforeEach( ( ) => {
        signInWithGoogle.mockImplementationOnce( async ( ) => {
          await signIn( factory( "LocalUser" ) );
          return { success: true };
        } );
      } );

      afterEach( async ( ) => {
        await signOut( );
      } );

      it( "shows my observations and closes Login", async ( ) => {
        const { navigationContainer } = renderAppWithNavigationContainer( );
        await openSignUpFromMyObservations( );
        await actor.press( screen.getByTestId( "ThirdPartySignIn.google" ) );
        expect( await findMyObservations( ) ).toBeVisible( );
        expect( navigationContainer.current.getRootState( ).routes.map( route => route.name ) )
          .toEqual( ["TabNavigator"] );
      } );
    } );

    describe( "signing in to the new account", ( ) => {
      beforeEach( ( ) => {
        authenticateUser.mockImplementationOnce( async ( ) => {
          await signIn( factory( "LocalUser" ) );
          return { success: true };
        } );
      } );

      afterEach( async ( ) => {
        await signOut( );
      } );

      it( "creates the account and closes Login", async ( ) => {
        const { navigationContainer } = renderAppWithNavigationContainer( );
        await submitCredentials( );
        expect( await findMyObservations( ) ).toBeVisible( );
        expect( registerUser ).toHaveBeenCalledWith( expect.objectContaining( {
          email: "new@example.com",
          login: "newuser",
        } ) );
        expect( useStore.getState( ).layout.justFinishedSignup ).toBe( true );
        expect( navigationContainer.current.getRootState( ).routes.map( route => route.name ) )
          .toEqual( ["TabNavigator"] );
      } );

      it( "turns on collection before logging sign_up", async ( ) => {
        setAnalyticsCollectionEnabled.mockClear( );
        logEvent.mockClear( );
        renderApp( );
        await submitCredentials( );
        expect( await findMyObservations( ) ).toBeVisible( );
        expect( setAnalyticsCollectionEnabled ).toHaveBeenCalledWith( undefined, true );
        expect( eventsNamed( "sign_up" ) ).toEqual( [
          ["sign_up", { method: "email" }],
        ] );
        const signUpCall = logEvent.mock.calls
          .findIndex( ( [, eventName] ) => eventName === "sign_up" );
        expect( setAnalyticsCollectionEnabled.mock.invocationCallOrder[0] )
          .toBeLessThan( logEvent.mock.invocationCallOrder[signUpCall] );
      } );
    } );

    it( "opens Learn More from the credentials screen and goes back to it", async ( ) => {
      const { navigationContainer } = renderAppWithNavigationContainer( );
      await continueToCredentialsScreen( );
      await actor.press( screen.getByText( i18next.t( "Learn-More" ) ) );
      expect( await screen.findByText( i18next.t( "COMMUNITY-GUIDELINES" ) ) ).toBeVisible( );
      act( ( ) => navigationContainer.current.goBack( ) );
      expect( await screen.findByTestId( "SignUpCredentialsScreen" ) ).toBeVisible( );
    } );

    it( "goes back through the sign-up screens to Login, keeping the email", async ( ) => {
      renderApp( );
      await continueToCredentialsScreen( );
      await actor.press( backButton( ) );
      expect( await screen.findByTestId( "SignUpEmailScreen" ) ).toBeVisible( );
      expect( screen.getByTestId( "SignUpEmailScreen.email" ) )
        .toHaveDisplayValue( "new@example.com" );
      await actor.press( screen.getByTestId( "SignUpEmailScreen.back" ) );
      expect( await screen.findByTestId( "Login.email" ) ).toBeVisible( );
      expect( queryMounted( "SignUpEmailScreen" ) ).toBeNull( );
      expect( queryMounted( "SignUpCredentialsScreen" ) ).toBeNull( );
    } );

    it( "can't go back while the account is being created", async ( ) => {
      let finishRegistration;
      registerUser.mockReturnValueOnce(
        new Promise( resolve => { finishRegistration = resolve; } ),
      );
      const pressHardwareBack = mockHardwareBack( );
      const { navigationContainer } = renderAppWithNavigationContainer( );
      await submitCredentials( );
      expect( backButton( ) ).toBeDisabled( );
      expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).toBe( false );
      expect( pressHardwareBack( ) ).toBe( true );
      expect( screen.getByTestId( "SignUpCredentialsScreen" ) ).toBeVisible( );
      await act( async ( ) => finishRegistration( "Something went wrong" ) );
      expect( await screen.findByText( "Something went wrong" ) ).toBeVisible( );
      expect( backButton( ) ).toBeEnabled( );
      expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).toBe( true );
      pressHardwareBack( );
      expect( await screen.findByTestId( "SignUpEmailScreen" ) ).toBeVisible( );
    } );

    it( "returns to the one Login when signing in to the new account fails", async ( ) => {
      authenticateUser.mockResolvedValueOnce( { success: false } );
      renderApp( );
      await submitCredentials( );
      expect( await screen.findByTestId( "Login.email" ) ).toBeVisible( );
      expect( screen.getAllByTestId( "Login.email", { includeHiddenElements: true } ) )
        .toHaveLength( 1 );
      expect( queryMounted( "SignUpEmailScreen" ) ).toBeNull( );
      expect( queryMounted( "SignUpCredentialsScreen" ) ).toBeNull( );
    } );

    describe( "when the user goes back while signing in", ( ) => {
      let finishSignIn;

      const goBackWhileSigningIn = async ( ) => {
        await waitFor( ( ) => expect( backButton( ) ).toBeEnabled( ) );
        await actor.press( backButton( ) );
        return screen.findByTestId( "SignUpEmailScreen" );
      };

      beforeEach( ( ) => {
        authenticateUser.mockReturnValueOnce(
          new Promise( resolve => { finishSignIn = resolve; } ),
        );
      } );

      afterEach( async ( ) => {
        await signOut( );
      } );

      it( "shows my observations once the account is signed in", async ( ) => {
        renderApp( );
        await submitCredentials( );
        expect( await goBackWhileSigningIn( ) ).toBeVisible( );
        await act( async ( ) => {
          await signIn( factory( "LocalUser" ) );
          finishSignIn( { success: true } );
        } );
        expect( await findMyObservations( ) ).toBeVisible( );
      } );

      it( "stays on the email screen when signing in fails", async ( ) => {
        renderApp( );
        await submitCredentials( );
        expect( await goBackWhileSigningIn( ) ).toBeVisible( );
        await act( async ( ) => finishSignIn( { success: false } ) );
        expect( screen.getByTestId( "SignUpEmailScreen" ) ).toBeVisible( );
      } );
    } );
  } );

  describe( "for an install that finished the old onboarding", ( ) => {
    const mockUser = factory( "LocalUser" );

    beforeEach( ( ) => {
      mockOnboarding.shown = true;
    } );

    afterEach( async ( ) => {
      await signOut( );
    } );

    it( "shows the welcome step when signed out", async ( ) => {
      renderApp( );
      expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
    } );

    // The redirect pushes onboarding instead of resetting the root to it only
    // so these tests can pass. In jest, a root reset that removes a navigator
    // gets reverted: React Navigation's unmount cleanup for that navigator
    // writes back a stale copy of the root state. Cause unknown (jest setup or
    // React Navigation); on the iOS simulator the reset sticks. Switching the
    // redirect to a reset fails these tests for that reason alone
    it(
      "records the onboarding_v2_existing flow version when the flag turns on after launch",
      async ( ) => {
        setUserProperties.mockClear( );
        setStoreStateFeatureFlags( { } );
        renderApp( );
        await findMyObservations( );
        setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: true } );
        expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
        expect( lastUserProperties( ) ).toEqual( expect.objectContaining( {
          flow_version: "onboarding_v2_existing",
        } ) );
      },
    );

    it( "moves to the welcome step when the flag turns on after launch", async ( ) => {
      setStoreStateFeatureFlags( { } );
      renderApp( );
      await findMyObservations( );
      setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: true } );
      expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
      expect( screen.queryByTestId( "CustomTabBar" ) ).toBeNull( );
    } );

    it( "closes the app on Android back from the welcome step opened after launch", async ( ) => {
      const pressHardwareBack = mockHardwareBack( );
      const exitApp = jest.spyOn( BackHandler, "exitApp" ).mockImplementation( ( ) => { } );
      setStoreStateFeatureFlags( { } );
      renderApp( );
      await findMyObservations( );
      setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: true } );
      expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
      act( ( ) => { pressHardwareBack( ); } );
      expect( exitApp ).toHaveBeenCalled( );
      expect( screen.getByTestId( "Onboarding.welcome" ) ).toBeVisible( );
      exitApp.mockRestore( );
    } );

    it( "moves from Login to the welcome step when the flag turns on", async ( ) => {
      setStoreStateFeatureFlags( { } );
      renderApp( );
      await findMyObservations( );
      await actor.press( screen.getByText( i18next.t( "Already-have-an-iNaturalist-account" ) ) );
      expect( await screen.findByTestId( "Login.email" ) ).toBeVisible( );
      setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: true } );
      expect( await screen.findByTestId( "Onboarding.welcome" ) ).toBeVisible( );
      expect( screen.queryByTestId( "Login.email" ) ).toBeNull( );
    } );

    it( "doesn't move to onboarding when the flag turns on after logging in", async ( ) => {
      setStoreStateFeatureFlags( { } );
      authenticateUser.mockImplementationOnce( async ( ) => {
        await signIn( mockUser );
        return { success: true };
      } );
      renderApp( );
      await findMyObservations( );
      await actor.press( screen.getByText( i18next.t( "Already-have-an-iNaturalist-account" ) ) );
      await logIn( );
      expect( await screen.findByTestId( "CustomTabBar" ) ).toBeVisible( );
      setStoreStateFeatureFlags( { [FeatureFlag.OnboardingV2Enabled]: true } );
      await act( async ( ) => { jest.runOnlyPendingTimers( ); } );
      expect( screen.getByTestId( "CustomTabBar" ) ).toBeVisible( );
      expect( queryMounted( "Onboarding.welcome" ) ).toBeNull( );
    } );

    it( "keeps local observations through the steps to my observations", async ( ) => {
      const observation = factory( "LocalObservation" );
      await Observation.saveLocalObservationForUpload( observation, global.realm );
      renderApp( );
      await continueToLocationStep( );
      await continueFrom( "location_explainer" );
      expect( await screen.findByTestId( "CustomTabBar" ) ).toBeVisible( );
      expect( queryMounted( "Onboarding.welcome" ) ).toBeNull( );
      // The global test realm's useQuery returns nothing, so the list can't
      // show it
      expect( global.realm.objectForPrimaryKey( "Observation", observation.uuid ) ).not.toBeNull( );
      expect( mockOnboarding.v2Shown ).toBe( true );
    } );

    it( "finishes the steps after logging in from welcome", async ( ) => {
      authenticateUser.mockImplementationOnce( async ( ) => {
        await signIn( mockUser );
        return { success: true };
      } );
      renderApp( );
      await logInFrom( "welcome" );
      await logIn( );
      await continueFrom( "location_explainer" );
      expect( await screen.findByTestId( "CustomTabBar" ) ).toBeVisible( );
      expect( queryMounted( "Onboarding.location_explainer" ) ).toBeNull( );
      expect( mockOnboarding.v2Shown ).toBe( true );
    } );

    it( "doesn't show onboarding when signed in", async ( ) => {
      await signIn( mockUser );
      renderApp( );
      expect( await screen.findByTestId( "CustomTabBar" ) ).toBeVisible( );
      expect( queryMounted( "Onboarding.welcome" ) ).toBeNull( );
    } );

    it( "doesn't show onboarding again once the new onboarding is finished", async ( ) => {
      mockOnboarding.v2Shown = true;
      renderApp( );
      expect( await findMyObservations( ) ).toBeVisible( );
      expect( queryMounted( "Onboarding.welcome" ) ).toBeNull( );
    } );
  } );

  describe( "sign-up email step", ( ) => {
    const findEmailStep = ( ) => screen.findByTestId( "Onboarding.signup_email" );
    const continueButton = ( ) => screen.getByTestId( "Onboarding.signup_email.next" );

    it( "disables Continue until an email is entered", async ( ) => {
      renderApp( );
      await continueTo( "signup_email" );
      expect( continueButton( ) ).toBeDisabled( );
      await enterEmail( "   " );
      expect( continueButton( ) ).toBeDisabled( );
      await enterEmail( "new@example.com" );
      expect( continueButton( ) ).toBeEnabled( );
    } );

    it(
      "passes the trimmed email to the username/password step, and going back keeps it",
      async ( ) => {
        const { navigationContainer } = renderAppWithNavigationContainer( );
        await continueTo( "signup_email" );
        await enterEmail( " new@example.com " );
        await actor.press( continueButton( ) );
        expect( await screen.findByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
        expect( emailAvailable ).toHaveBeenCalledWith( "new@example.com" );
        expect( navigationContainer.current.getCurrentRoute( ).params ).toEqual( {
          email: "new@example.com",
        } );
        act( ( ) => navigationContainer.current.goBack( ) );
        expect( await findEmailStep( ) ).toBeVisible( );
        // Button ignores presses for a moment after each one
        await waitFor( ( ) => expect( continueButton( ) ).toBeEnabled( ) );
      },
    );

    it(
      "passes an internationalized domain to the username/password step as punycode",
      async ( ) => {
        const { navigationContainer } = renderAppWithNavigationContainer( );
        await continueTo( "signup_email" );
        await enterEmail( "anna@bücher.de" );
        await actor.press( continueButton( ) );
        expect( await screen.findByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
        expect( emailAvailable ).toHaveBeenCalledWith( "anna@xn--bcher-kva.de" );
        expect( navigationContainer.current.getCurrentRoute( ).params ).toEqual( {
          email: "anna@xn--bcher-kva.de",
        } );
      },
    );

    it( "shows an error and stays when the email is already in use", async ( ) => {
      emailAvailable.mockResolvedValueOnce( false );
      renderApp( );
      await continueTo( "signup_email" );
      await enterEmail( "taken@example.com" );
      await actor.press( continueButton( ) );
      expect( await screen.findByText(
        i18next.t( "That-email-is-already-associated-with-an-account" ),
      ) ).toBeVisible( );
      expect( screen.getByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
      expect( screen.queryByTestId( "Onboarding.signup_credentials" ) ).toBeNull( );
    } );

    it( "shows an error and stays when the email isn't valid, and clears it on edit", async ( ) => {
      renderApp( );
      await continueTo( "signup_email" );
      await enterEmail( "test@email" );
      await actor.press( continueButton( ) );
      const invalidEmailError = i18next.t( "Please-enter-a-valid-email-address" );
      expect( await screen.findByText( invalidEmailError ) ).toBeVisible( );
      expect( emailAvailable ).not.toHaveBeenCalled( );
      expect( screen.getByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
      expect( screen.queryByTestId( "Onboarding.signup_credentials" ) ).toBeNull( );
      await enterEmail( ".com" );
      expect( screen.queryByText( invalidEmailError ) ).toBeNull( );
    } );

    it(
      "shows a connection error when the email can't be checked, and clears it on edit",
      async ( ) => {
        emailAvailable.mockRejectedValueOnce( new Error( "Network request failed" ) );
        renderApp( );
        await continueTo( "signup_email" );
        await enterEmail( "new@example.com" );
        await actor.press( continueButton( ) );
        const connectionError = i18next.t( "Connection-problem-Please-try-again-later" );
        expect( await screen.findByText( connectionError ) ).toBeVisible( );
        await enterEmail( "x" );
        expect( screen.queryByText( connectionError ) ).toBeNull( );
      },
    );

    it( "clears a connection error when Continue is pressed again", async ( ) => {
      let finishRetry;
      emailAvailable
        .mockRejectedValueOnce( new Error( "Network request failed" ) )
        .mockReturnValueOnce( new Promise( resolve => { finishRetry = resolve; } ) );
      renderApp( );
      await continueTo( "signup_email" );
      await enterEmail( "new@example.com" );
      await actor.press( continueButton( ) );
      const connectionError = i18next.t( "Connection-problem-Please-try-again-later" );
      expect( await screen.findByText( connectionError ) ).toBeVisible( );
      // Button ignores presses for a moment after each one
      await waitFor( ( ) => expect( continueButton( ) ).toBeEnabled( ) );
      await actor.press( continueButton( ) );
      expect( screen.queryByText( connectionError ) ).toBeNull( );
      await act( async ( ) => finishRetry( true ) );
      expect( await screen.findByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
    } );

    it( "locks the email field while the email is being checked", async ( ) => {
      let finishCheck;
      emailAvailable.mockReturnValueOnce( new Promise( resolve => { finishCheck = resolve; } ) );
      renderApp( );
      await continueTo( "signup_email" );
      await enterEmail( "taken@example.com" );
      await actor.press( continueButton( ) );
      const emailField = screen.getByTestId( "Onboarding.signup_email.email" );
      expect( emailField ).toBeDisabled( );
      await act( async ( ) => finishCheck( false ) );
      expect( emailField ).toBeEnabled( );
    } );

    it( "stays where the user went back to when the check finishes afterward", async ( ) => {
      let finishCheck;
      emailAvailable.mockReturnValueOnce( new Promise( resolve => { finishCheck = resolve; } ) );
      renderApp( );
      await continueTo( "signup_email" );
      await enterEmail( "new@example.com" );
      await actor.press( continueButton( ) );
      await actor.press( screen.getByTestId( "Onboarding.signup_email.back" ) );
      expect( await screen.findByTestId( "Onboarding.impact" ) ).toBeVisible( );
      expect( screen.queryByTestId( "Onboarding.signup_email" ) ).toBeNull( );
      await act( async ( ) => finishCheck( true ) );
      expect( screen.getByTestId( "Onboarding.impact" ) ).toBeVisible( );
      expect( screen.queryByTestId( "Onboarding.signup_credentials" ) ).toBeNull( );
    } );

    it( "holds off Continue and the Google button while signing in with Google", async ( ) => {
      let finishSignIn;
      signInWithGoogle.mockReturnValueOnce( new Promise( resolve => { finishSignIn = resolve; } ) );
      renderApp( );
      await continueTo( "signup_email" );
      await enterEmail( "new@example.com" );
      const googleButton = screen.getByTestId( "ThirdPartySignIn.google" );
      await actor.press( googleButton );
      expect( continueButton( ) ).toBeDisabled( );
      expect( googleButton ).toBeDisabled( );
      await act( async ( ) => finishSignIn( { success: false } ) );
      expect( continueButton( ) ).toBeEnabled( );
      expect( googleButton ).toBeEnabled( );
      expect( screen.queryByTestId( "Onboarding.location_explainer" ) ).toBeNull( );
    } );

    describe( "signing in with Google", ( ) => {
      beforeEach( ( ) => {
        signInWithGoogle.mockImplementation( async ( ) => {
          await signIn( factory( "LocalUser" ) );
          return { success: true, isNewAccount: false };
        } );
      } );

      afterEach( async ( ) => {
        await signOut( );
      } );

      it( "shows the location step after signing in during onboarding", async ( ) => {
        renderApp( );
        await continueTo( "signup_email" );
        await actor.press( screen.getByTestId( "ThirdPartySignIn.google" ) );
        expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
        expect( screen.queryByTestId( "Onboarding.signup_email" ) ).toBeNull( );
        expect( mockOnboarding.shown ).toBe( false );
      } );

      it( "logs login, not sign_up, for the existing account", async ( ) => {
        renderApp( );
        await continueTo( "signup_email" );
        logEvent.mockClear( );
        await actor.press( screen.getByTestId( "ThirdPartySignIn.google" ) );
        await screen.findByTestId( "Onboarding.location_explainer" );
        expect( eventsNamed( "login", "sign_up" ) ).toEqual( [
          ["login", { method: "google" }],
        ] );
      } );

      it( "shows the location step when signing in turns OnboardingV2Enabled off", async ( ) => {
        signInWithGoogle.mockImplementationOnce( async ( ) => {
          await signIn( factory( "LocalUser" ) );
          setStoreStateFeatureFlags( { } );
          return { success: true, isNewAccount: false };
        } );
        renderApp( );
        await continueTo( "signup_email" );
        await actor.press( screen.getByTestId( "ThirdPartySignIn.google" ) );
        expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
        expect( screen.queryByTestId( "OnboardingCarousel" ) ).toBeNull( );
      } );
    } );
  } );

  describe( "sign-up username/password step", ( ) => {
    const createButton = ( ) => screen.getByTestId( "Onboarding.signup_credentials.next" );
    const backButton = ( ) => screen.getByTestId( "Onboarding.signup_credentials.back" );
    const findCredentialsStep = ( ) => screen.findByTestId( "Onboarding.signup_credentials" );

    const submitCredentials = async ( ) => {
      await continueTo( "signup_credentials" );
      await enterCredentials( "newuser", "a-good-password" );
      await agreeToTerms( );
      await actor.press( createButton( ) );
    };

    const goBackWhileSigningIn = async ( ) => {
      await waitFor( ( ) => expect( backButton( ) ).toBeEnabled( ) );
      await actor.press( backButton( ) );
      return screen.findByTestId( "Onboarding.signup_email" );
    };

    it( "disables the create button until everything is provided", async ( ) => {
      renderApp( );
      await continueTo( "signup_credentials" );
      expect( createButton( ) ).toBeDisabled( );
      await enterCredentials( "   ", "a-good-password" );
      await agreeToTerms( );
      expect( createButton( ) ).toBeDisabled( );
      await enterCredentials( "newuser", "" );
      expect( createButton( ) ).toBeEnabled( );
      await agreeToTerms( );
      expect( createButton( ) ).toBeDisabled( );
      await actor.press( screen.getByText( /I agree to the Terms of Use/ ) );
      expect( createButton( ) ).toBeEnabled( );
    } );

    describe( "signing in to the new account", ( ) => {
      beforeEach( ( ) => {
        authenticateUser.mockImplementationOnce( async ( ) => {
          await signIn( factory( "LocalUser" ) );
          return { success: true };
        } );
      } );

      afterEach( async ( ) => {
        await signOut( );
      } );

      it( "creates the account with the email step's email, then shows location", async ( ) => {
        renderApp( );
        await continueTo( "signup_credentials" );
        await enterCredentials( " newuser ", "a-good-password" );
        await agreeToTerms( );
        await actor.press( createButton( ) );
        expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
        expect( registerUser ).toHaveBeenCalledWith( expect.objectContaining( {
          email: "new@example.com",
          login: "newuser",
          password: "a-good-password",
          pi_consent: true,
          data_transfer_consent: true,
        } ) );
        expect( authenticateUser ).toHaveBeenCalledWith(
          "newuser",
          "a-good-password",
          expect.anything( ),
        );
        expect( mockOnboarding.shown ).toBe( false );
      } );
    } );

    it.each( [
      [
        "shorter than 6 characters",
        "abc12",
        "Please-make-sure-your-password-is-at-least-6-characters",
      ],
      ["\"password\" in any case", "PassWord", "Please-choose-a-different-password"],
    ] )( "refuses a password that is %s", async ( _description, password, errorKey ) => {
      renderApp( );
      await continueTo( "signup_credentials" );
      await enterCredentials( "newuser", password );
      await agreeToTerms( );
      await actor.press( createButton( ) );
      expect( await screen.findByText( i18next.t( errorKey ) ) ).toBeVisible( );
      expect( registerUser ).not.toHaveBeenCalled( );
      expect( screen.getByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
    } );

    it( "says a taken username is unavailable, and clears the error on edit", async ( ) => {
      registerUser.mockResolvedValueOnce( "Username has already been taken" );
      renderApp( );
      await continueTo( "signup_credentials" );
      await enterCredentials( "taken", "a-good-password" );
      await agreeToTerms( );
      await actor.press( createButton( ) );
      expect( await screen.findByText( "That username is unavailable" ) ).toBeVisible( );
      expect( authenticateUser ).not.toHaveBeenCalled( );
      expect( screen.getByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
      await enterCredentials( "2", "" );
      expect( screen.queryByText( "That username is unavailable" ) ).toBeNull( );
    } );

    it( "shows the server's own message for other registration errors", async ( ) => {
      registerUser.mockResolvedValueOnce( "Something went wrong" );
      renderApp( );
      await submitCredentials( );
      expect( await screen.findByText( "Something went wrong" ) ).toBeVisible( );
      expect( authenticateUser ).not.toHaveBeenCalled( );
      expect( screen.getByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
    } );

    it( "exits sign-up to the location step without creating an account", async ( ) => {
      renderApp( );
      await continueTo( "signup_credentials" );
      await confirmExit( "signup_credentials", "EXIT" );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
      expect( registerUser ).not.toHaveBeenCalled( );
    } );

    it( "opens Learn More over the step and keeps what was entered", async ( ) => {
      renderApp( );
      await continueTo( "signup_credentials" );
      await enterCredentials( "newuser", "a-good-password" );
      await agreeToTerms( );
      await actor.press( screen.getByText( i18next.t( "Learn-More" ) ) );
      expect( await screen.findByText( i18next.t( "COMMUNITY-GUIDELINES" ) ) ).toBeVisible( );
      await actor.press( screen.getByTestId( "BackButton" ) );
      expect( await findCredentialsStep( ) ).toBeVisible( );
      await waitFor( ( ) => expect( createButton( ) ).toBeEnabled( ) );
    } );

    it.each( [
      ["fails", ( ) => Promise.resolve( { success: false } )],
      ["throws", ( ) => Promise.reject( new Error( "Fetch user without a login" ) )],
    ] )(
      "shows Login over the email step when signing in to the new account %s",
      async ( _how, signInResult ) => {
        authenticateUser.mockImplementationOnce( signInResult );
        renderApp( );
        await submitCredentials( );
        expect( await screen.findByTestId( "Login.email" ) ).toBeVisible( );
        expect( queryMounted( "Onboarding.signup_credentials" ) ).toBeNull( );
        await closeLogin( );
        expect( await screen.findByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
        expect( queryMounted( "Onboarding.signup_credentials" ) ).toBeNull( );
      },
    );

    it( "shows the location step after logging in once sign-in has failed", async ( ) => {
      authenticateUser.mockResolvedValueOnce( { success: false } );
      renderApp( );
      await submitCredentials( );
      await logIn( );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
    } );

    it.each( [
      ["offline", ( ) => Promise.resolve( undefined )],
      ["because the request throws", ( ) => Promise.reject( new Error( "Something broke" ) )],
    ] )(
      "doesn't sign in and unlocks the step when registering fails %s",
      async ( _why, registration ) => {
        registerUser.mockImplementationOnce( registration );
        renderApp( );
        await submitCredentials( );
        expect( await screen.findByText(
          i18next.t( "Connection-problem-Please-try-again-later" ),
        ) ).toBeVisible( );
        expect( authenticateUser ).not.toHaveBeenCalled( );
        expect( screen.getByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
        expect( backButton( ) ).toBeEnabled( );
        expect( queryMounted( "Login.email" ) ).toBeNull( );
      },
    );

    it(
      "locks leaving, Learn More and the fields while the account is being created, and "
      + "unlocks them when that fails",
      async ( ) => {
        let finishRegistration;
        registerUser.mockReturnValueOnce(
          new Promise( resolve => { finishRegistration = resolve; } ),
        );
        const pressHardwareBack = mockHardwareBack( );
        const { navigationContainer } = renderAppWithNavigationContainer( );
        await submitCredentials( );
        expect( backButton( ) ).toBeDisabled( );
        expect( screen.getByTestId( "Onboarding.signup_credentials.close" ) ).toBeDisabled( );
        expect( screen.getByTestId( "Onboarding.signup_credentials.username" ) ).toBeDisabled( );
        expect( screen.getByTestId( "Onboarding.signup_credentials.password" ) ).toBeDisabled( );
        await actor.press( screen.getByText( i18next.t( "Learn-More" ) ) );
        expect( screen.queryByText( i18next.t( "COMMUNITY-GUIDELINES" ) ) ).toBeNull( );
        expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).toBe( false );
        expect( pressHardwareBack( ) ).toBe( true );
        expect( screen.getByTestId( "Onboarding.signup_credentials" ) ).toBeVisible( );
        await act( async ( ) => finishRegistration( "Something went wrong" ) );
        expect( await screen.findByText( "Something went wrong" ) ).toBeVisible( );
        expect( backButton( ) ).toBeEnabled( );
        expect( screen.getByTestId( "Onboarding.signup_credentials.username" ) ).toBeEnabled( );
        expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).toBe( true );
        pressHardwareBack( );
        expect( await screen.findByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
      },
    );

    it(
      "shows the location step when the account is signed in after the user went back",
      async ( ) => {
        let finishSignIn;
        authenticateUser.mockReturnValueOnce(
          new Promise( resolve => { finishSignIn = resolve; } ),
        );
        renderApp( );
        await submitCredentials( );
        expect( await goBackWhileSigningIn( ) ).toBeVisible( );
        await act( async ( ) => finishSignIn( { success: true } ) );
        expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
      },
    );

    it(
      "stays on the email step when signing in fails after the user went back",
      async ( ) => {
        let finishSignIn;
        authenticateUser.mockReturnValueOnce(
          new Promise( resolve => { finishSignIn = resolve; } ),
        );
        renderApp( );
        await submitCredentials( );
        expect( await goBackWhileSigningIn( ) ).toBeVisible( );
        await act( async ( ) => finishSignIn( { success: false } ) );
        expect( screen.getByTestId( "Onboarding.signup_email" ) ).toBeVisible( );
        expect( queryMounted( "Login.email" ) ).toBeNull( );
      },
    );
  } );

  describe( "username step after Apple or Google creates an account", ( ) => {
    const GENERATED_LOGIN = "naturalist4821";
    // Shaped like the inaturalistjs HTTP error for a taken login, before
    // handleError parses it
    const TAKEN_ERROR = Object.assign( new Error( "HTTP 422" ), {
      status: 422,
      response: {
        status: 422,
        url: "https://api.inaturalist.org/v1/users/1",
        json: async ( ) => ( {
          status: "422",
          errors: [{
            errorCode: 422,
            message: JSON.stringify( { errors: { login: ["has already been taken"] } } ),
            from: "externalAPI",
            stack: null,
          }],
        } ),
      },
    } );

    const usernameField = testID => screen.getByTestId( `${testID}.username` );
    const createButton = testID => screen.getByTestId( `${testID}.next` );

    const userUpdates = ( ) => inatjs.users.update.mock.calls.map( ( [params] ) => params );

    const signInWithGoogleFrom = async scope => {
      await actor.press( within( scope ).getByTestId( "ThirdPartySignIn.google" ) );
    };

    const finishUsernameStep = async ( testID, newLogin ) => {
      await screen.findByTestId( testID );
      if ( newLogin ) {
        await actor.clear( usernameField( testID ) );
        await actor.type( usernameField( testID ), newLogin );
      }
      await agreeToTerms( testID );
      await actor.press( createButton( testID ) );
    };

    beforeEach( ( ) => {
      logEvent.mockClear( );
      inatjs.users.update.mockReset( );
      inatjs.users.update.mockResolvedValue( { id: 1 } );
      signInWithGoogle.mockImplementation( async ( ) => {
        await signIn( factory( "LocalUser", { login: GENERATED_LOGIN } ) );
        return { success: true, isNewAccount: true };
      } );
    } );

    afterEach( async ( ) => {
      await signOut( );
    } );

    it(
      "shows the username step from the email step, keeps the generated name, and records "
      + "the agreement",
      async ( ) => {
        renderApp( );
        await signInWithGoogleFrom( await continueTo( "signup_email" ) );
        const testID = "Onboarding.signup_username";
        expect( await screen.findByTestId( testID ) ).toBeVisible( );
        expect( usernameField( testID ) ).toHaveDisplayValue( GENERATED_LOGIN );
        expect( createButton( testID ) ).toBeDisabled( );
        expect( screenViews( ) ).toContainEqual( screenView( "signup_username", 10 ) );
        expect( eventsNamed( "sign_up", "login" ) ).toEqual( [
          ["sign_up", { method: "google" }],
        ] );

        await finishUsernameStep( testID );
        expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
        expect( userUpdates( ) ).toEqual( [
          { id: expect.any( Number ), user: { pi_consent: true, data_transfer_consent: true } },
        ] );
        expect( useStore.getState( ).layout.justFinishedSignup ).toBe( true );
        expect( mockOnboarding.shown ).toBe( false );
      },
    );

    it( "renames the account to the name the user chose", async ( ) => {
      renderApp( );
      await signInWithGoogleFrom( await continueTo( "signup_email" ) );
      await finishUsernameStep( "Onboarding.signup_username", "my-own-name" );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
      expect( userUpdates( ) ).toEqual( [{
        id: expect.any( Number ),
        user: { pi_consent: true, data_transfer_consent: true, login: "my-own-name" },
      }] );
      expect( global.realm.objects( "User" ).filtered( "signedIn == true" )[0].login )
        .toEqual( "my-own-name" );
      expect( await isCurrentUser( "my-own-name" ) ).toBe( true );
    } );

    it( "keeps the name as the server saved it, which is lowercase", async ( ) => {
      inatjs.users.update.mockResolvedValue( { id: 1, login: "my-own-name" } );
      renderApp( );
      await signInWithGoogleFrom( await continueTo( "signup_email" ) );
      await finishUsernameStep( "Onboarding.signup_username", "My-Own-Name" );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
      expect( userUpdates( )[0].user.login ).toEqual( "My-Own-Name" );
      expect( global.realm.objects( "User" ).filtered( "signedIn == true" )[0].login )
        .toEqual( "my-own-name" );
      expect( await isCurrentUser( "my-own-name" ) ).toBe( true );
    } );

    it( "says a taken name is unavailable and stays, leaving the account's name", async ( ) => {
      inatjs.users.update.mockRejectedValue( TAKEN_ERROR );
      renderApp( );
      await signInWithGoogleFrom( await continueTo( "signup_email" ) );
      await finishUsernameStep( "Onboarding.signup_username", "taken" );
      expect( await screen.findByText( "That username is unavailable" ) ).toBeVisible( );
      expect( screen.getByTestId( "Onboarding.signup_username" ) ).toBeVisible( );
      expect( global.realm.objects( "User" ).filtered( "signedIn == true" )[0].login )
        .toEqual( GENERATED_LOGIN );
    } );

    it( "has no way back from the username step", async ( ) => {
      const pressHardwareBack = mockHardwareBack( );
      const { navigationContainer } = renderAppWithNavigationContainer( );
      await signInWithGoogleFrom( await continueTo( "signup_email" ) );
      expect( await screen.findByTestId( "Onboarding.signup_username" ) ).toBeVisible( );
      expect( screen.queryByTestId( "Onboarding.signup_username.back" ) ).toBeNull( );
      expect( screen.queryByTestId( "Onboarding.signup_username.close" ) ).toBeNull( );
      expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).toBe( false );
      expect( pressHardwareBack( ) ).toBe( true );
      expect( screen.getByTestId( "Onboarding.signup_username" ) ).toBeVisible( );
    } );

    it( "shows the onboarding username step from Login opened on welcome", async ( ) => {
      renderApp( );
      await logInFrom( "welcome" );
      await signInWithGoogleFrom( screen.getByTestId( "Login.container" ) );
      expect( await screen.findByTestId( "Onboarding.signup_username" ) ).toBeVisible( );
      expect( queryMounted( "Login.email" ) ).toBeNull( );
      expect( screenViews( ) ).toContainEqual( screenView( "signup_username", 10 ) );
      await finishUsernameStep( "Onboarding.signup_username" );
      expect( await screen.findByTestId( "Onboarding.location_explainer" ) ).toBeVisible( );
    } );

    it(
      "shows Login's username screen with no way back once onboarding is done, then my "
      + "observations",
      async ( ) => {
        mockOnboarding.shown = true;
        mockOnboarding.v2Shown = true;
        const pressHardwareBack = mockHardwareBack( );
        const { navigationContainer } = renderAppWithNavigationContainer( );
        await findMyObservations( );
        await actor.press( screen.getByText( i18next.t( "Already-have-an-iNaturalist-account" ) ) );
        await signInWithGoogleFrom( await screen.findByTestId( "Login.container" ) );
        const testID = "SignUpUsernameScreen";
        expect( await screen.findByTestId( testID ) ).toBeVisible( );
        expect( screen.queryByTestId( `${testID}.back` ) ).toBeNull( );
        expect( navigationContainer.current.getCurrentOptions( ).gestureEnabled ).toBe( false );
        expect( pressHardwareBack( ) ).toBe( true );
        expect( screen.getByTestId( testID ) ).toBeVisible( );
        expect( screenViews( ) ).toEqual( [] );

        await finishUsernameStep( testID );
        expect( await findMyObservations( ) ).toBeVisible( );
        expect( useStore.getState( ).layout.justFinishedSignup ).toBe( true );
        expect( navigationContainer.current.getRootState( ).routes.map( route => route.name ) )
          .toEqual( ["TabNavigator"] );
      },
    );

    it(
      "shows Login's username screen from Login's sign-up screen once onboarding is done, "
      + "then my observations",
      async ( ) => {
        mockOnboarding.shown = true;
        mockOnboarding.v2Shown = true;
        const { navigationContainer } = renderAppWithNavigationContainer( );
        await findMyObservations( );
        await actor.press( screen.getByText( i18next.t( "Already-have-an-iNaturalist-account" ) ) );
        await signUpFromLogin( );
        await signInWithGoogleFrom( await screen.findByTestId( "SignUpEmailScreen" ) );
        const testID = "SignUpUsernameScreen";
        expect( await screen.findByTestId( testID ) ).toBeVisible( );
        expect( usernameField( testID ) ).toHaveDisplayValue( GENERATED_LOGIN );

        await finishUsernameStep( testID );
        expect( await findMyObservations( ) ).toBeVisible( );
        expect( userUpdates( ) ).toEqual( [
          { id: expect.any( Number ), user: { pi_consent: true, data_transfer_consent: true } },
        ] );
        expect( useStore.getState( ).layout.justFinishedSignup ).toBe( true );
        expect( navigationContainer.current.getRootState( ).routes.map( route => route.name ) )
          .toEqual( ["TabNavigator"] );
      },
    );
  } );
} );
