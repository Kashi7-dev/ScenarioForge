export const DATABASE_NAME = "scenarioforge-db";

export const DATABASE_VERSION = 1;

export const OBJECT_STORES = {
  GAMES: "games",

  MEDIA: "media",

  SETTINGS: "settings",
} as const;

export const DATABASE_INDEXES = {
  GAME_UPDATED_AT: "by-updated-at",

  MEDIA_TYPE: "by-type",

  MEDIA_UPDATED_AT: "by-updated-at",
} as const;
