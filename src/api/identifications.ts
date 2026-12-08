import { SIMILAR_SPECIES_FIELDS } from "api/fields";
import inatjs from "inaturalistjs";
import Identification from "realmModels/Identification";

import type { ErrorWithResponse } from "./error";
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

// Humans aren't a useful look-alike
const HUMAN_TAXON_ID = 43584;

const SIMILAR_SPECIES_PARAMS = {
  without_taxon_id: HUMAN_TAXON_ID,
  fields: SIMILAR_SPECIES_FIELDS,
};

const fetchSimilarSpecies = async (
  params: ApiUntypedParams = {},
  opts: ApiOpts = {},
) => {
  try {
    const response: ApiResponse<ApiSimilarSpecies> = await inatjs.identifications
      .similar_species( { ...SIMILAR_SPECIES_PARAMS, ...params }, opts );
    return response.results;
  } catch ( e ) {
    return handleError(
      e as ErrorWithResponse,
      { context: { functionName: "fetchSimilarSpecies", opts } },
    );
  }
};

export {
  createIdentification,
  fetchSimilarSpecies,
  updateIdentification,
};
