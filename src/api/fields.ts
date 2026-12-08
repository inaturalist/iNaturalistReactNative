export const PHOTO_FIELDS = {
  attribution: true,
  hidden: true,
  id: true,
  license_code: true,
  url: true,
} as const;

// The set of fields required to get all information we want
// to store in realm
export const TAXON_PERSISTABLE_FIELDS = {
  ancestor_ids: true,
  default_photo: PHOTO_FIELDS,
  iconic_taxon_name: true,
  id: true,
  name: true,
  preferred_common_name: true,
  rank: true,
  rank_level: true,
};

export const TAXON_SUMMARY_FIELDS = {
  ...TAXON_PERSISTABLE_FIELDS,
  is_active: true,
};

export const MATCH_TAXON_FIELDS = {
  ...TAXON_PERSISTABLE_FIELDS,
  conservation_status: {
    authority: true,
    iucn: true,
    status: true,
  },
  taxon_photos: {
    photo: {
      hidden: true,
      id: true,
      url: true,
    },
  },
  wikipedia_summary: true,
  wikipedia_url: true,
};

export const LIMITED_TAXON_FIELDS = {
  ...TAXON_SUMMARY_FIELDS,
  default_photo: {
    id: true,
    url: true,
  },
  representative_photo: {
    id: true,
    url: true,
  },
  taxon_photos: {
    photo: {
      url: true,
    },
  },
};

const OBSERVATION_FIELD_FIELDS = {
  allowed_values: true,
  datatype: true,
  description: true,
  id: true,
  name: true,
};

const PROJECT_OBSERVATION_FIELDS_FIELDS = {
  id: true,
  observation_field: OBSERVATION_FIELD_FIELDS,
  position: true,
  required: true,
};

// Operand objects (taxon, place, etc.) are only returned with rule_details: true
const PROJECT_OBSERVATION_RULE_FIELDS = {
  id: true,
  operand_id: true,
  operator: true,
  place: {
    display_name: true,
    id: true,
  },
  taxon: TAXON_PERSISTABLE_FIELDS,
};

export const PROJECT_SUMMARY_FIELDS = {
  icon: true,
  id: true,
  project_type: true,
  rule_preferences: {
    field: true,
    value: true,
  },
  title: true,
};

export const PROJECT_DETAIL_FIELDS = {
  ...PROJECT_SUMMARY_FIELDS,
  admins: {
    user: {
      // These are the fields we need to show the UserListItem component
      icon_url: true,
      id: true,
      login: true,
    },
  },
  description: true,
  header_image_url: true,
  membership_model: true,
  place_id: true,
  project_observation_fields: PROJECT_OBSERVATION_FIELDS_FIELDS,
  project_observation_rules: PROJECT_OBSERVATION_RULE_FIELDS,
  user_ids: true,
};

export const PROJECT_SUMMARY_POF_FIELDS = {
  ...PROJECT_SUMMARY_FIELDS,
  project_observation_fields: PROJECT_OBSERVATION_FIELDS_FIELDS,
  project_observation_rules: PROJECT_OBSERVATION_RULE_FIELDS,
};

export const PROJECT_FIELDS_ALL = "all";

export const OBSERVATION_FIELD_VALUE_FIELDS = {
  id: true,
  field_id: true,
  uuid: true,
  value: true,
};

export const PROJECT_OBSERVATION_FIELDS = {
  id: true,
  project: PROJECT_SUMMARY_FIELDS,
  project_id: true,
  uuid: true,
};

// inatjs.project.posts does not return parent because the project is the parent
export const POST_FOR_PROJECT_FIELDS = {
  body: true,
  id: true,
  published_at: true,
  title: true,
};

export const POST_FOR_USER_FIELDS = {
  ...POST_FOR_PROJECT_FIELDS,
  parent: {
    id: true,
    icon_url: true,
  },
};

export const POST_DETAILS = {
  body: true,
  id: true,
  published_at: true,
  title: true,
};

export const ICONIC_TAXA_COUNTS_FIELDS = {
  count: true,
  taxon: {
    name: true,
  },
};

export const SIMILAR_SPECIES_FIELDS = {
  count: true,
  taxon: {
    default_photo: {
      url: true,
    },
    iconic_taxon_name: true,
    name: true,
    preferred_common_name: true,
    rank: true,
    rank_level: true,
  },
};

export const SPECIES_COUNTS_SUMMARY_FIELDS = {
  taxon: {
    id: true,
  },
};

export const SPECIES_COUNTS_VERBOSE_SUMMARY_FIELDS = {
  taxon: {
    iconic_taxon_name: true,
    id: true,
    name: true,
    preferred_common_name: true,
  },
};

export const SPECIES_COUNTS_DETAILS_FIELDS = {
  taxon: LIMITED_TAXON_FIELDS,
};

export const METRICS_FIELDS = {
  metric: true,
  agree: true,
  user_id: true,
};
