import type { GameRecord, MediaRecord } from "../types";

import { BACKUP_FORMAT, BACKUP_VERSION, type BackupManifest } from "./types";

export function createBackupManifest(
  games: GameRecord[],
  media: MediaRecord[],
): BackupManifest {
  const mediaEntries = media.map((record) => {
    const { blob, ...metadata } = record;

    return {
      id: record.id,
      record: metadata,
      ...(blob
        ? {
            blobPath: `media/${encodeURIComponent(record.id)}.blob`,
          }
        : {}),
    };
  });

  return {
    format: BACKUP_FORMAT,

    version: BACKUP_VERSION,

    application: "ScenarioForge",

    createdAt: new Date().toISOString(),

    contents: {
      games: games.length,

      media: media.length,

      localMedia: media.filter((item) => item.asset.source === "local").length,

      remoteMedia: media.filter((item) => item.asset.source === "remote")
        .length,

      publicMedia: media.filter((item) => item.asset.source === "public")
        .length,
    },

    games,

    media: mediaEntries,
  };
}
