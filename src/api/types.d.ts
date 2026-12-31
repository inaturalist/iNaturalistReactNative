export interface ApiDefaultResult {
  id: number;
}

export interface ApiCount {
  count: number;
}

export interface ApiOpts {
  api_token?: string | null;
}

export interface ApiParams {
  per_page?: number;
  page?: number;
  fields?: "all" | object;
  rule_details?: boolean;
  ttl?: number;
}

export interface ApiGetByIdParams extends ApiParams {
  id: number;
}

// Params for wrappers that don't have endpoint-specific types yet
export type ApiUntypedParams = object;

export interface ApiPlace {
  id?: number;
  name?: string;
  display_name?: string;
  place_type?: number | null;
}

export interface ApiPost {
  body: string;
  id: number;
  published_at: string;
  title: string;
}

// When using POST_FOR_USER_FIELDS
export interface ApiPostForUser extends ApiPost {
  parent: {
    id: number;
    icon_url: string | null;
  };
}

export interface ProjectRulePreference {
  field: string;
  // e.g. members_only is a boolean
  value: string | number | boolean | null;
}

interface ApiObservationField {
  allowed_values: string | null;
  datatype: string;
  description: string | null;
  id: number;
  name: string;
}

interface ApiProjectObservationField {
  id: number;
  observation_field: ApiObservationField;
  position: number;
  required: boolean | null;
}

export interface ApiResponse<T> {
  total_results: number;
  page: number;
  per_page: number;
  results: T[];
}

export interface ApiObservationsUpdatesParams extends ApiParams {
  observations_by?: "owner" | "following";
}

// Model types, need to be ordered by reference

interface ApiAnnouncement {
  id: string;
  start: number;
  dismissible: boolean;
  body: string;
}

interface ApiFlag {
  id?: number;
}

interface ApiModeratorAction {
  id?: number;
}

interface ApiMedia {
  attribution?: string;
  flags?: ApiFlag[];
  hidden?: boolean;
  id?: number;
  license_code?: string;
  moderator_actions?: ApiModeratorAction[];
  uuid?: string;
}

interface ApiPhoto extends ApiMedia {
  original_dimensions?: {
    height?: number;
    width?: number;
  };
  url?: string;
}

interface ApiSound extends ApiMedia {
  file_content_type?: string;
  file_url?: string;
  native_sound_id?: number;
}

export interface ApiObservationPhoto {
  id?: number;
  photo?: ApiPhoto;
  position?: number;
  uuid?: string;
}

export interface ApiPhotoWithLicense {
  photo: {
    licenseCode?: string | null;
    license_code?: string | null;
  };
}

export interface ApiObservationSound {
  id?: number;
  sound?: ApiSound;
  position?: number;
  uuid?: string;
}

export interface ApiTaxon {
  ancestor_ids?: number[];
  default_photo?: ApiPhoto;
  representative_photo?: ApiPhoto;
  iconic_taxon_name?: string;
  id?: number;
  name?: string;
  preferred_common_name?: string;
  rank?: string;
  rank_level?: number;
  taxonPhotos?: { photo: ApiPhoto }[];
  defaultPhoto?: ApiPhoto;
}

// An identification picked out as a good example for its taxon, as
// fetchExemplarIdentifications returns it
export interface ApiExemplarIdentification {
  id: number;
  identification?: {
    body?: string | null;
    user?: {
      icon_url?: string | null;
      id?: number;
      login?: string;
    };
  };
}

export interface ApiRecord {
  created_at?: string;
  id?: number;
  updated_at?: string;
}

export interface ApiUser extends ApiRecord {
  description?: string;
  icon_url?: string;
  id?: number;
  identifications_count?: number;
  journal_posts_count?: number;
  locale?: string;
  login?: string;
  name?: string;
  observations_count?: number;
  prefers_no_tracking?: boolean;
  roles?: string[];
  site?: {
    id?: number;
    name?: string;
  };
  species_count?: number;
}

// When using LIMITED_TAXON_FIELDS
export interface ApiTaxonLimited extends ApiRecord {
  ancestor_ids: number[];
  default_photo: {
    id: number;
    url: string | null;
  } | null;
  iconic_taxon_name: string | null;
  name: string;
  preferred_common_name: string | null;
  rank: string;
  rank_level: number;
  representative_photo: {
    id: number;
    url: string | null;
  } | null;
  taxon_photos: {
    photo: {
      url: string | null;
    } | null;
  }[];
}

// When using TAXON_PERSISTABLE_FIELDS
export interface ApiTaxonPersistable {
  ancestor_ids: number[];
  default_photo: {
    attribution: string;
    hidden: boolean;
    id: number;
    license_code: string | null;
    url: string | null;
  } | null;
  iconic_taxon_name: string | null;
  id: number;
  name: string;
  preferred_common_name: string | null;
  rank: string;
  rank_level: number;
}

export interface ApiMatchTaxon extends ApiTaxonPersistable {
  conservation_status: {
    authority: string | null;
    iucn: number;
    status: string;
  } | null;
  taxon_photos: {
    photo: {
      hidden: boolean;
      id: number;
      url: string | null;
    } | null;
  }[];
  wikipedia_summary: string | null;
  wikipedia_url: string | null;
}

// users/me when using REMOTE_USER_FIELDS. Nullability follows iNaturalistAPI's
// lib/models/user.js as of 9f9738d6 (2026-10-28), not its OpenAPI schema
export interface ApiUserMe {
  created_at: string;
  description: string | null;
  icon_url: string | null;
  id: number;
  identifications_count: number;
  journal_posts_count: number;
  locale: string | null;
  login: string;
  monthly_supporter: boolean;
  name: string | null;
  observations_count: number;
  place_id: number | null;
  prefers_common_names: boolean;
  prefers_no_tracking: boolean;
  prefers_scientific_name_first: boolean;
  roles: string[];
  site: {
    name: string;
  } | null;
  species_count: number;
  updated_at: string;
}

type Operator =
  | "georeferenced?"
  | "captive?"
  | "coordinates_shareable_by_project_curators?"
  | "has_a_photo?"
  | "has_a_sound?"
  | "has_media?"
  | "identified?"
  | "verifiable?"
  | "wild?"
  | "on_list?";

// Certain rules fetched with PROJECT_OBSERVATION_RULE_FIELDS
interface ApiRule {
  id: number;
  operand_id: null;
  operator: Operator;
}

// Certain rules fetched with PROJECT_OBSERVATION_RULE_FIELDS
interface ApiRuleHasOF {
  id: number;
  operand_id: number;
  operator: "has_observation_field?";
}

// Certain rules fetched with PROJECT_OBSERVATION_RULE_FIELDS
interface ApiRuleInPlace {
  id: number;
  operand_id: number;
  operator: "observed_in_place?";
  place: {
    id: number;
    display_name: string | null;
  } | null;
}

// Certain rules fetched with PROJECT_OBSERVATION_RULE_FIELDS
interface ApiRuleInTaxon {
  id: number;
  operand_id: number;
  operator: "in_taxon?";
  taxon: ApiTaxonPersistable | null;
}

export type ApiProjectObservationRule = ApiRule | ApiRuleHasOF | ApiRuleInPlace | ApiRuleInTaxon;

// "", null, "bioblitz", "contest", and "assessment" are all traditional
export type ApiProjectType =
  | "collection"
  | "umbrella"
  | ""
  | "bioblitz"
  | "contest"
  | "assessment"
  | null;

// Result from using PROJECT_SUMMARY_FIELDS
export interface ApiProjectSummary {
  icon: string;
  id: number;
  project_type: ApiProjectType;
  rule_preferences: ProjectRulePreference[];
  title: string;
}

// Result from using PROJECT_DETAIL_FIELDS
export interface ApiProject extends ApiProjectSummary {
  admins: {
    user: {
      icon_url: string | null;
      id: number;
      login: string;
    };
  }[] | null;
  description: string;
  header_image_url: string | null;
  membership_model: "inviteonly" | "open" | null;
  place_id: number | null;
  project_observation_fields: ApiProjectObservationField[];
  project_observation_rules: ApiProjectObservationRule[];
  user_ids: number[];
}

// Result from using PROJECT_SUMMARY_POF_FIELDS
export interface ApiProjectSummaryWithPOF extends ApiProjectSummary {
  project_observation_fields: ApiProjectObservationField[];
  project_observation_rules: ApiProjectObservationRule[];
}

export interface ApiComment {
  body?: string;
  user?: ApiUser;
  id: number;
  hidden?: boolean;
  uuid: string;
  created_at: string;
}

export interface ApiIdentification {
  body?: string;
  current?: boolean;
  taxon?: ApiTaxon;
  user?: ApiUser;
  hidden?: boolean;
}

export interface ApiSubscription {
  id?: number;
  user_id?: number;
}

export interface ApiNotification {
  comment?: ApiComment;
  comment_id?: number;
  created_at: string;
  id: number;
  identification?: ApiIdentification;
  identification_id?: number;
  notifier_type: string;
  resource_uuid: string;
  viewed?: boolean;
}

export interface ApiProjectObservation {
  id: number;
  project: ApiProjectSummary;
  project_id: number;
  uuid: string;
}

// When using OBSERVATION_FIELD_VALUE_FIELDS
export interface ApiObservationFieldValue {
  id: number;
  field_id: number;
  uuid: string;
  value: string;
}

export interface ApiObservation extends ApiRecord {
  comments?: ApiComment[];
  identifications?: ApiIdentification[];
  non_traditional_projects?: { project: ApiProjectSummary }[];
  observation_photos?: ApiObservationPhoto[];
  observation_sounds?: ApiObservationSound[];
  project_observations?: ApiProjectObservation[];
  ofvs?: ApiObservationFieldValue[];
  taxon?: ApiTaxon;
  time_observed_at?: string;
  user?: ApiUser;
  uuid: string;
}

export interface ApiRelationship extends ApiRecord {
  following?: boolean;
  // For some reason inaturalistjs is changing friend_user to friendUser on the fly.
  // https://github.com/inaturalist/inaturalistjs/blob/35534d90f67c4e724a5679a53e99a39cc167a8f5/lib/models/relationship.js#L7-L8
  friendUser?: {
    id?: number;
  };
}

export interface ApiSuggestion {
  taxon: ApiTaxon;
  combined_score: number;
}

export interface ApiSimilarSpecies {
  count: number;
  taxon: ApiTaxonPersistable;
}

// Observation counts keyed by month, "1" for January. Unlike other responses,
// `results` is an object rather than an array
export interface ApiMonthOfYearHistogram {
  results: {
    month_of_year: Record<string, number>;
  };
}

export interface ApiTotalBounds {
  swlat: number;
  swlng: number;
  nelat: number;
  nelng: number;
}

export interface ApiObservationsSearchResponse extends ApiResponse<ApiObservation> {
  total_bounds?: ApiTotalBounds;
}

export const ORDER_BY_CREATED_AT = "created_at";
export const ORDER_BY_GEO_SCORE = "geo_score";
export const ORDER_BY_ID = "id";
export const ORDER_BY_OBSERVED_ON = "observed_on";
export const ORDER_BY_RANDOM = "random";
export const ORDER_BY_SPECIES_GUESS = "species_guess";
export const ORDER_BY_UPDATED_AT = "updated_at";
export const ORDER_BY_VOTES = "votes";

export const ORDER_ASC = "asc";
export const ORDER_DESC = "desc";

// Filters accepted by every endpoint backed by the observations search, e.g. /observations,
// /observations/observers, /observations/identifiers. Sorting and pagination params differ by
// endpoint, so those belong on the per-endpoint params interfaces.
export interface ApiObservationFilterParams extends ApiParams {
  captive?: boolean;
  created_d1?: string;
  created_d2?: string;
  created_on?: string;
  d1?: string;
  d2?: string;
  endemic?: boolean;
  hrank?: string;
  iconic_taxa?: string[];
  identified?: boolean;
  introduced?: boolean;
  lat?: number;
  lng?: number;
  lrank?: string;
  month?: number[];
  native?: boolean;
  nelat?: number;
  nelng?: number;
  not_user_id?: number;
  observed_on?: string;
  photo_license?: string;
  photos?: boolean;
  place_id?: number;
  project_id?: number;
  quality_grade?: string[];
  radius?: number;
  reviewed?: boolean;
  sounds?: boolean;
  swlat?: number;
  swlng?: number;
  taxon_id?: number;
  taxon_ids?: number[];
  unobserved_by_user_id?: number;
  user_id?: number;
  verifiable?: boolean;
  viewer_id?: number;
}

export interface ApiObservationsSearchParams extends ApiObservationFilterParams {
  id_above?: number;
  id_below?: number;
  order?: typeof ORDER_ASC | typeof ORDER_DESC;
  order_by?: typeof ORDER_BY_CREATED_AT |
    typeof ORDER_BY_GEO_SCORE |
    typeof ORDER_BY_ID |
    typeof ORDER_BY_OBSERVED_ON |
    typeof ORDER_BY_RANDOM |
    typeof ORDER_BY_SPECIES_GUESS |
    typeof ORDER_BY_UPDATED_AT |
    typeof ORDER_BY_VOTES;
  return_bounds?: boolean;
}

// When using SPECIES_COUNTS_SUMMARY_FIELDS
export interface ApiSpeciesCountSummary extends ApiRecord {
  taxon: {
    id: number;
  };
}

// When using SPECIES_COUNTS_VERBOSE_SUMMARY_FIELDS
export interface ApiSpeciesCountVerboseSummary extends ApiCount {
  taxon: {
    ancestor_ids: number[];
    iconic_taxon_name: string | null;
    id: number;
    name: string;
    preferred_common_name: string | null;
    rank: string;
    rank_level: number;
  } | null;
}

// When using SPECIES_COUNTS_DETAILS_FIELDS
export interface ApiSpeciesCountDetails extends ApiCount {
  taxon: ApiTaxonLimited;
}

// When using METRIC_FIELDS
export interface ApiQualityMetric extends ApiRecord {
  agree: boolean;
  metric: string;
  user_id: number | null;
}
