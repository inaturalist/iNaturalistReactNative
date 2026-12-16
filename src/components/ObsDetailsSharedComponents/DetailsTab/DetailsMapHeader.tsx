import type { ObscurationExplanationObservation }
  from "components/ObsDetailsSharedComponents/DetailsTab/ObscurationExplanation";
import ObscurationExplanation
  from "components/ObsDetailsSharedComponents/DetailsTab/ObscurationExplanation";
import {
  ObservationLocation,
} from "components/SharedComponents";
import type { ObservationLocationObservation }
  from "components/SharedComponents/ObservationLocation";
import { View } from "components/styledComponents";
import React from "react";
import type { UserPojo } from "realmModels/User";

// Place and coordinates come from ObservationLocation. user is only on an
// obscured observation, which is when ObscurationExplanation reads it.
export type DetailsMapHeaderObservation = ObservationLocationObservation
  & ObscurationExplanationObservation;

interface Props {
  currentUser: UserPojo | null;
  observation: DetailsMapHeaderObservation;
}

const DetailsMapHeader = ( {
  currentUser,
  observation,
}: Props ) => (
  <View className="flex-1 flex-col">
    <ObservationLocation
      observation={observation}
      withCoordinates
    />
    {observation.obscured && (
      <ObscurationExplanation
        textClassName="mt-3"
        observation={observation}
        currentUser={currentUser}
      />
    ) }
  </View>
);

export default DetailsMapHeader;
