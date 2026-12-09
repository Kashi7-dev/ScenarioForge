import type { GameRecord, MediaRecord } from "../types";

import { getDatabase } from "../database";

import { OBJECT_STORES } from "../constants";

import { PersistenceError, executePersistenceOperation } from "../errors";

import type { BackupManifest, BackupMediaEntry } from "./types";
import { validateBackupRestorePayload } from "./backupValidation";
// ==========================================
// PREPARE GAME RECORDS
// ==========================================

function prepareGameRecords(manifest: BackupManifest): GameRecord[] {
  const ids = new Set<string>();

  return manifest.games.map((record) => {
    if (
      !record ||
      typeof record.id !== "string" ||
      !record.id.trim() ||
      !record.game ||
      record.game.id !== record.id
    ) {
      throw new PersistenceError(
        "INVALID_RECORD",
        "Backup contains an invalid game record.",
      );
    }

    if (ids.has(record.id)) {
      throw new PersistenceError(
        "INVALID_RECORD",
        `Duplicate Game ID: ${record.id}`,
      );
    }

    ids.add(record.id);

    return structuredClone(record);
  });
}

// ==========================================
// PREPARE MEDIA RECORDS
// ==========================================

function prepareMediaRecords(
  entries: BackupMediaEntry[],
  mediaBlobs: Map<string, Blob>,
): MediaRecord[] {
  const ids = new Set<string>();

  return entries.map((entry) => {
    if (
      !entry ||
      typeof entry.id !== "string" ||
      !entry.id.trim() ||
      !entry.record ||
      entry.record.id !== entry.id ||
      entry.record.asset?.id !== entry.id
    ) {
      throw new PersistenceError(
        "INVALID_RECORD",
        "Backup contains an invalid media record.",
      );
    }

    if (ids.has(entry.id)) {
      throw new PersistenceError(
        "INVALID_RECORD",
        `Duplicate Media ID: ${entry.id}`,
      );
    }

    ids.add(entry.id);

    const record = structuredClone(entry.record);

    if (record.asset.source === "local") {
      const blob = mediaBlobs.get(entry.id);

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new PersistenceError(
          "INVALID_RECORD",
          `Missing or invalid Blob for media: ${entry.id}`,
        );
      }

      if (record.asset.url !== undefined) {
        throw new PersistenceError(
          "INVALID_RECORD",
          `Local media must not contain an Object URL: ${entry.id}`,
        );
      }

      const restoredBlob = new Blob([blob], {
        type: record.asset.mimeType ?? blob.type,
      });

      return {
        ...record,
        blob: restoredBlob,
      } as MediaRecord;
    }

    if (
      !record.asset.url ||
      record.asset.url.toLowerCase().startsWith("blob:")
    ) {
      throw new PersistenceError(
        "INVALID_RECORD",
        `Invalid persistent URL for media: ${entry.id}`,
      );
    }

    return record as MediaRecord;
  });
}

// ==========================================
// ATOMIC RESTORE
// ==========================================

export async function restoreBackupAtomically(
  manifest: BackupManifest,
  mediaBlobs: Map<string, Blob>,
): Promise<void> {
  // Prepare and validate all records before
  // touching the current IndexedDB data.
  const validationErrors = validateBackupRestorePayload(manifest, mediaBlobs);

  if (validationErrors.length > 0) {
    throw new PersistenceError(
      "INVALID_RECORD",
      `Backup validation failed: ${validationErrors.join("; ")}`,
    );
  }
  const gameRecords = prepareGameRecords(manifest);

  const mediaRecords = prepareMediaRecords(manifest.media, mediaBlobs);

  await executePersistenceOperation(
    async () => {
      const db = await getDatabase();

      const tx = db.transaction(
        [OBJECT_STORES.GAMES, OBJECT_STORES.MEDIA],
        "readwrite",
      );

      try {
        const gamesStore = tx.objectStore(OBJECT_STORES.GAMES);

        const mediaStore = tx.objectStore(OBJECT_STORES.MEDIA);

        // Clear both stores inside the same transaction.
        await Promise.all([gamesStore.clear(), mediaStore.clear()]);

        // Restore Games.
        for (const record of gameRecords) {
          await gamesStore.put(record);
        }

        // Restore Media, including local Blobs.
        for (const record of mediaRecords) {
          await mediaStore.put(record);
        }

        // Commit both stores together.
        await tx.done;
      } catch (error) {
        // Abort both stores if any operation fails.
        try {
          tx.abort();
        } catch {
          // Transaction may already be closed.
        }

        await tx.done.catch(() => undefined);

        throw error;
      }
    },

    "WRITE_FAILED",

    "Unable to restore ScenarioForge backup.",
  );
}
