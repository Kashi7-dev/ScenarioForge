import type { DBSchema } from "idb";

import type { Game } from "../types/game";

import type { MediaAsset } from "../admin/types/media";

// ==========================================
// GAME RECORD
// ==========================================

export interface GameRecord {
  id: string;

  game: Game;

  createdAt: string;

  updatedAt: string;
}

// ==========================================
// MEDIA RECORD
// ==========================================

export type PersistentMediaAsset = Omit<MediaAsset, "url"> & {
  url?: string;
};

export interface MediaRecord {
  id: string;

  asset: PersistentMediaAsset;

  blob?: Blob;

  updatedAt: string;
}

// ==========================================
// SETTINGS RECORD
// ==========================================

export interface SettingRecord {
  key: string;

  value: unknown;

  updatedAt: string;
}

// ==========================================
// DATABASE SCHEMA
// ==========================================

export interface ScenarioForgeDB extends DBSchema {
  games: {
    key: string;

    value: GameRecord;

    indexes: {
      "by-updated-at": string;
    };
  };

  media: {
    key: string;

    value: MediaRecord;

    indexes: {
      "by-type": "image" | "video";

      "by-updated-at": string;
    };
  };

  settings: {
    key: string;

    value: SettingRecord;
  };
}
