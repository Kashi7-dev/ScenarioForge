export const DOCUMENT_FORMAT = "scenarioforge" as const;

export const CURRENT_SCHEMA_VERSION = 1 as const;

export const SUPPORTED_SCHEMA_VERSIONS = [1] as const;

export const SERIALIZATION_CONFIG = {
  FILE_EXTENSION: ".json",

  MIME_TYPE: "application/json",

  MAX_FILE_SIZE: 10 * 1024 * 1024,

  JSON_INDENT: 2,
} as const;
