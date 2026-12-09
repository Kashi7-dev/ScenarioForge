import type { GameRecord, MediaRecord } from "../types";

export const BACKUP_FORMAT = "scenarioforge-backup";

export const BACKUP_VERSION = 1;

export interface BackupManifest {
  format: typeof BACKUP_FORMAT;

  version: typeof BACKUP_VERSION;

  application: "ScenarioForge";

  createdAt: string;

  contents: {
    games: number;
    media: number;
    localMedia: number;
    remoteMedia: number;
    publicMedia: number;
  };

  games: GameRecord[];

  media: BackupMediaEntry[];
}

export interface BackupMediaEntry {
  id: string;

  record: Omit<MediaRecord, "blob"> & {
    blob?: never;
  };

  blobPath?: string;
}

export interface BackupPreview {
  valid: boolean;

  createdAt?: string;

  gameCount: number;

  mediaCount: number;

  localMediaCount: number;

  remoteMediaCount: number;

  publicMediaCount: number;

  totalMediaBytes: number;

  errors: string[];

  warnings: string[];
}

export interface BackupValidationResult {
  preview: BackupPreview;

  manifest?: BackupManifest;

  mediaBlobs?: Map<string, Blob>;
}
