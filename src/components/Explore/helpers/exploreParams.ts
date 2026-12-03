// Collection of helpers that help prepare API request parameters

import type {
  ApiObservationsSearchParams,
  ApiObservationsSearchResponse,
} from "api/types";
import { addSeconds, formatISO, parseISO } from "date-fns";
import last from "lodash/last";

interface ApiObservationsSearchParamsForInfiniteQuery extends ApiObservationsSearchParams {
  pageParam: number | string | undefined | null;
}

// Gets the next page param for Explore given the last page
//
// Pagination using our API is complicated. The page param will only work
// for the first 10k results. Frequently-updated result sets (like the
// default), can potentially show duplicate observations on subsequent
// pages using the page param as well. To avoid both of those issues, we're
// paginating results using the id_below / id_above or d1 / d2 params when
// possible, i.e. when sorting by date created or date observed. Other
// sorts must use the page param and suffer the limitations described
// above.
//
// Date created sorts use id_below / id_above rather than created_d1 /
// created_d2 because observation ids are assigned in upload order
function getNextPageParamForExplore(
  lastPage: ApiObservationsSearchResponse,
  params: ApiObservationsSearchParams,
) {
  const lastObs = last( lastPage.results );
  const orderBy = params.order_by;

  // Returning null tells useInfiniteQuery there is no next page, so the
  // query method should not even run. If there are no observations in the
  // results, we're done and can stop requesting new pages.
  if ( !lastObs ) return null;

  // Date created sorts paginate by id, so we store the id of the last
  // observation as the "page"
  if ( orderBy === "created_at" ) {
    return lastObs.id;
  }

  // Date observed sorts need to use d1 / d2 to paginate results, so we're
  // storing a datetime from the last observation as the "page" and we'll use
  // that to adjust the query when we perform it
  if ( orderBy === "observed_on" ) {
    const lastObsDate = lastObs?.time_observed_at;

    // If there are results but the last one doesn't have a datetime, we're
    // also done... but this is probably impossible.
    if ( !lastObsDate ) {
      return null;
    }

    const lastObsDateParsed = parseISO( lastObsDate );
    // Adding / subtracting a second helps us not include this last
    // observation on the next page of results
    const newObsDate = addSeconds( lastObsDateParsed, params.order === "asc"
      ? 1
      : -1 );
    return formatISO( newObsDate );
  }

  // Any sort that isn't observed_on or created_at and isn't the default
  // (blank, meaning created_at) should use basic pagination.
  if ( typeof ( orderBy ) === "string" ) {
    return lastPage.page + 1;
  }

  // If we got here that means orderBy is undefined or null, i.e. the
  // default sort order by id
  return lastObs?.id;
}

// Actually modifieds the Explore API params before the request to include the
// page params
function addPageParamsForExplore( params: ApiObservationsSearchParamsForInfiniteQuery ) {
  // pageParam itself is not an API param
  const { pageParam, ...newParams } = params;

  // For the purposes of Explore, an undefined page or a page of 0 is the
  // default state before any data has loaded, so those values mean we're
  // requesting the first page
  const requestingFirstPage = typeof ( pageParam ) === "undefined" || pageParam === 0;
  if ( requestingFirstPage ) {
    // For the first page and only for the first page, we need to retrieve
    // the georaphic bounds of the results so we can pan and zoom the map
    // to contain them
    newParams.return_bounds = true;
  } else if ( newParams.order_by === "observed_on" && typeof ( pageParam ) === "string" ) {
    // If we're ordering by date observed, we are "paginating" by date and
    // getNextPageParam will have set the pageParam to a date string from
    // the last obs in the previous page
    if ( params.order === "asc" ) {
      newParams.d1 = pageParam;
    } else {
      newParams.d2 = pageParam;
    }
  } else if ( newParams.order_by === "created_at" && typeof ( pageParam ) === "number" ) {
    // If we're ordering by date created, getNextPageParam will have set the
    // pageParam to the id of the last obs in the previous page
    if ( params.order === "asc" ) {
      newParams.id_above = pageParam;
    } else {
      newParams.id_below = pageParam;
    }
  } else if ( typeof ( newParams.order_by ) === "string" && typeof ( pageParam ) === "number" ) {
    // If this is any kind of sort other than the date sorts and isn't the
    // default (blank), assume basic pagination using the page param
    newParams.page = pageParam;
  } else {
    // If we're using default sort order by id, getNextPageParam will have
    // set pageParam to a serial id
    newParams.id_below = Number( pageParam );
  }
  return newParams;
}

export {
  addPageParamsForExplore,
  getNextPageParamForExplore,
};
