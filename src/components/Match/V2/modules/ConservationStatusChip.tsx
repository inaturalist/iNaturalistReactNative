import type { ApiMatchTaxon } from "api/types";
import type { MatchV2State } from "components/Match/V2/types";
import Chip from "components/SharedComponents/Chip";
import React from "react";
import { useTranslation } from "sharedHooks";

export type ConservationStatus = "threatened" | "endangered";

// Whether the header has a row for the status chip. Only an AI species-rank
// match should get one
export const showsStatusRow = ( state: MatchV2State ) => (
  state.kind === "species"
  && !state.isHuman
  && !state.isOffline
);

// The chip for the taxon's global IUCN status: Near Threatened and Vulnerable
// show as threatened, Endangered and Critically Endangered as endangered, and
// anything else gets no chip
export const getConservationStatus = (
  taxon: ApiMatchTaxon | null | undefined,
): ConservationStatus | undefined => {
  const iucn = taxon?.conservation_status?.iucn ?? 0;
  if ( iucn >= 20 && iucn <= 30 ) return "threatened";
  return iucn >= 40 && iucn <= 50
    ? "endangered"
    : undefined;
};

interface Props {
  status: ConservationStatus;
}

const ConservationStatusChip = ( { status }: Props ) => {
  const { t } = useTranslation( );
  const labels: Record<ConservationStatus, string> = {
    threatened: t( "THREATENED" ),
    endangered: t( "ENDANGERED" ),
  };
  return (
    <Chip
      testID="MatchV2.conservationStatusChip"
      variant="neutral"
      text={labels[status]}
    />
  );
};

export default ConservationStatusChip;
