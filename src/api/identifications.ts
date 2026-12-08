import { SIMILAR_SPECIES_FIELDS } from "api/fields";
import { HUMAN_TAXON_ID } from "appConstants/taxa";
import inatjs from "inaturalistjs";
import Identification from "realmModels/Identification";

import type { ErrorWithResponse, INatApiError } from "./error";
import handleError from "./error";
import type {
  ApiOpts, ApiResponse, ApiSimilarSpecies, ApiUntypedParams,
} from "./types";

const PARAMS = {
  fields: Identification.ID_FIELDS,
};

const createIdentification = async (
  params: ApiUntypedParams = {},
  opts: ApiOpts = {},
) => {
  try {
    const { results } = await inatjs.identifications.create( { ...PARAMS, ...params }, opts );
    return results;
  } catch ( e ) {
    return handleError(
      e as ErrorWithResponse,
      { context: { functionName: "createIdentification", opts } },
    );
  }
};

const updateIdentification = async (
  params: ApiUntypedParams = {},
  opts: ApiOpts = {},
) => {
  try {
    const { results } = await inatjs.identifications.update( { ...PARAMS, ...params }, opts );
    return results;
  } catch ( e ) {
    return handleError(
      e as ErrorWithResponse,
      { context: { functionName: "updateIdentification", opts } },
    );
  }
};

interface SimilarSpeciesParams {
  locale?: string;
}

const fetchSimilarSpecies = async (
  taxonId: number,
  params: SimilarSpeciesParams = {},
  opts: ApiOpts = {},
): Promise<ApiResponse<ApiSimilarSpecies> | null | ErrorWithResponse | INatApiError> => {
  try {
    const response = await inatjs.identifications.similar_species(
      {
        ...params,
        taxon_id: taxonId,
        // Humans aren't a useful look-alike
        without_taxon_id: HUMAN_TAXON_ID,
        fields: SIMILAR_SPECIES_FIELDS,
      },
      opts,
    );
    if ( !response ) { return null; }
    return response;
  } catch ( e ) {
    return handleError(
      e as ErrorWithResponse,
      { context: { functionName: "fetchSimilarSpecies", taxonId, opts } },
    );
  }
};

export {
  createIdentification,
  fetchSimilarSpecies,
  updateIdentification,
};
