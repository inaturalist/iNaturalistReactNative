import { MATCH_TAXON_FIELDS, PHOTO_FIELDS } from "api/fields";
import inatjs from "inaturalistjs";

import type { ErrorWithResponse, INatApiError } from "./error";
import handleError from "./error";
import type {
  ApiMatchTaxon, ApiOpts, ApiPhotoWithLicense, ApiResponse, ApiUntypedParams,
} from "./types";

const ANCESTOR_FIELDS = {
  name: true,
  preferred_common_name: true,
  rank: true,
  rank_level: true,
};

// These fields should work with all /taxa endpoints
const FIELDS = {
  ancestor_ids: true,
  default_photo: {
    url: true,
  },
  iconic_taxon_name: true,
  name: true,
  preferred_common_name: true,
  rank: true,
  rank_level: true,
  wikipedia_url: true,
};

const PARAMS = {
  fields: FIELDS,
};

interface RemoteTaxonWithPhotos {
  taxonPhotos?: ApiPhotoWithLicense[];
  taxon_photos?: ApiPhotoWithLicense[];
}

function mapTaxonPhotoToLocalSchema<T extends ApiPhotoWithLicense>( taxonPhoto: T ): T {
  taxonPhoto.photo.licenseCode = taxonPhoto.photo.licenseCode
    || taxonPhoto.photo.license_code;
  return taxonPhoto;
}
function mapToLocalSchema<T extends RemoteTaxonWithPhotos>( taxon: T ): T {
  taxon.taxonPhotos = taxon?.taxonPhotos?.map( mapTaxonPhotoToLocalSchema );
  taxon.taxon_photos = taxon?.taxon_photos?.map( mapTaxonPhotoToLocalSchema );
  return taxon;
}

// TODO: let callers pass their own `fields`; this replaces them
async function fetchTaxon(
  id: number | number[],
  params: ApiUntypedParams = {},
  opts: ApiOpts = {},
) {
  try {
    const fetchParams = {
      ...PARAMS,
      ...params,
      fields: {
        ...FIELDS,
        ancestors: ANCESTOR_FIELDS,
        children: ANCESTOR_FIELDS,
        establishment_means: {
          establishment_means: true,
          id: true,
          place: {
            id: true,
            display_name: true,
          },
        },
        listed_taxa: {
          establishment_means: true,
          id: true,
          list: {
            title: true,
          },
          place: {
            id: true,
          },
        },
        taxon_photos: {
          photo: PHOTO_FIELDS,
        },
        wikipedia_summary: true,
      },
    };
    const response = await inatjs.taxa.fetch( id, fetchParams, opts );
    if ( typeof id === "number" ) {
      const results = response?.results;
      if ( !results || results.length === 0 ) return null;

      return mapToLocalSchema( results[0] );
    }
    return response;
  } catch ( e ) {
    return handleError(
      e as ErrorWithResponse,
      { context: { functionName: "fetchTaxon", id, opts } },
    );
  }
}

interface MatchTaxonParams {
  locale?: string;
}

const fetchMatchTaxon = async (
  id: number,
  params: MatchTaxonParams = {},
  opts: ApiOpts = {},
): Promise<ApiResponse<ApiMatchTaxon> | null | ErrorWithResponse | INatApiError> => {
  try {
    const response = await inatjs.taxa.fetch(
      id,
      { ...params, fields: MATCH_TAXON_FIELDS },
      opts,
    );
    if ( !response ) { return null; }
    return response;
  } catch ( e ) {
    return handleError(
      e as ErrorWithResponse,
      { context: { functionName: "fetchMatchTaxon", id, opts } },
    );
  }
};

async function searchTaxa( params: ApiUntypedParams = {}, opts: ApiOpts = {} ) {
  try {
    const searchParams = { ...PARAMS, ...params };
    const { results } = await inatjs.taxa.search( searchParams, opts );
    return results;
  } catch ( e ) {
    return handleError( e as ErrorWithResponse, { context: { functionName: "searchTaxa", opts } } );
  }
}

export {
  fetchMatchTaxon,
  fetchTaxon,
  searchTaxa,
};
