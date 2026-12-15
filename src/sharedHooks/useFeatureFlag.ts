import type { FeatureFlag } from "stores/createFeatureFlagSlice";
import { hardcodedFeatureFlagDefaults } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";

export type FeatureFlagSource = "override" | "api" | "hardcoded";

interface FeatureFlagLayers {
  override: boolean | null;
  apiValue: boolean | undefined;
  hardcoded: boolean;
}

// The first layer with a value wins. An API value of `false` counts as a value: only a flag
// missing from the API response falls through to the hard-coded default
export const resolveFeatureFlag = ( {
  override,
  apiValue,
  hardcoded,
}: FeatureFlagLayers ): { enabled: boolean; source: FeatureFlagSource } => {
  if ( override !== null ) {
    return { enabled: override, source: "override" };
  }
  if ( apiValue !== undefined ) {
    return { enabled: apiValue, source: "api" };
  }
  return { enabled: hardcoded, source: "hardcoded" };
};

export const useFeatureFlagLayers = ( featureFlagKey: FeatureFlag ): FeatureFlagLayers => {
  const override = useStore( state => state.featureFlagDebugOverrides[featureFlagKey] );
  const apiValue = useStore( state => state.featureFlagApiValues[featureFlagKey] );
  return {
    override,
    apiValue,
    hardcoded: hardcodedFeatureFlagDefaults[featureFlagKey],
  };
};

const useFeatureFlag = ( featureFlagKey: FeatureFlag ) => resolveFeatureFlag(
  useFeatureFlagLayers( featureFlagKey ),
).enabled;

export default useFeatureFlag;
