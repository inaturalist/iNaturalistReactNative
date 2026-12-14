import { act, renderHook } from "@testing-library/react-native";
import useOnboardingFlagPending from "components/Onboarding/useOnboardingFlagPending";
import useStore from "stores/useStore";

describe( "useOnboardingFlagPending", ( ) => {
  beforeEach( ( ) => {
    useStore.setState( {
      featureFlagApiValues: {},
      featureFlagApiStatus: { state: "idle" },
    } );
  } );

  it( "stops being pending once the flags load, and stays that way through a refetch", ( ) => {
    const { result } = renderHook( ( ) => useOnboardingFlagPending( ) );
    expect( result.current ).toBe( true );

    act( ( ) => useStore.getState( ).setFeatureFlagApiValues( {}, false ) );
    expect( result.current ).toBe( false );

    act( ( ) => useStore.getState( ).setFeatureFlagApiLoading( ) );
    expect( result.current ).toBe( false );
  } );

  it( "isn't pending when it mounts after the flags loaded, even through a refetch", ( ) => {
    act( ( ) => useStore.getState( ).setFeatureFlagApiValues( {}, false ) );
    const { result } = renderHook( ( ) => useOnboardingFlagPending( ) );
    expect( result.current ).toBe( false );

    act( ( ) => useStore.getState( ).setFeatureFlagApiLoading( ) );
    expect( result.current ).toBe( false );
  } );
} );
