import { renderHook } from "@testing-library/react-native";
import useFeatureFlag, { resolveFeatureFlag } from "sharedHooks/useFeatureFlag";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";

const setApiValues = values => useStore.getState( ).setFeatureFlagApiValues( values, true );

const layers = overrides => ( {
  override: null,
  apiValue: undefined,
  hardcoded: false,
  ...overrides,
} );

describe( "resolveFeatureFlag", ( ) => {
  it.each( [
    // hardcoded, apiValue, override, expected enabled, expected source
    [false, undefined, null, false, "hardcoded"],
    [true, undefined, null, true, "hardcoded"],
    [false, true, null, true, "api"],
    [true, false, null, false, "api"],
    [true, false, true, true, "override"],
    [true, undefined, false, false, "override"],
    [false, true, false, false, "override"],
  ] )(
    "hardcoded %p, API %p, override %p resolves to %p from %p",
    ( hardcoded, apiValue, override, enabled, source ) => {
      expect( resolveFeatureFlag( layers( { hardcoded, apiValue, override } ) ) )
        .toEqual( { enabled, source } );
    },
  );
} );

describe( "useFeatureFlag", ( ) => {
  const PROJECTS = FeatureFlag.TraditionalProjectsEnabled;

  it( "returns the hard-coded default before any API values arrive", ( ) => {
    const { result } = renderHook( ( ) => useFeatureFlag( PROJECTS ) );
    expect( result.current ).toBe( false );
  } );

  it( "lets an API value turn a default-off flag on", ( ) => {
    setApiValues( { [PROJECTS]: true } );
    const { result } = renderHook( ( ) => useFeatureFlag( PROJECTS ) );
    expect( result.current ).toBe( true );
  } );

  it( "lets a Debug override win over an API value", ( ) => {
    setApiValues( { [PROJECTS]: true } );
    useStore.getState( ).setFeatureFlagDebugOverride( PROJECTS, false );
    const { result } = renderHook( ( ) => useFeatureFlag( PROJECTS ) );
    expect( result.current ).toBe( false );
  } );
} );
