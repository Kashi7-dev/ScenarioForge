import type { MediaAsset } from "../../admin/types/media";
import type { BackupManifest } from "./types";

import { restoreBackupAtomically } from "./backupRestoreService";
import { validateBackupRestorePayload } from "./backupValidation";

import { objectUrlManager } from "../services/objectUrlManager";
import { gamePersistenceService } from "../services/gamePersistenceService";
import { mediaPersistenceService } from "../services/mediaPersistenceService";

import { useGameStore } from "../../admin/stores/useGameStore";
import { useMediaStore } from "../../admin/stores/useMediaStore";

import { usePersistenceStore } from "../stores/usePersistenceStore";
import { useMediaPersistenceStore } from "../stores/useMediaPersistenceStore";

let restoreInProgress = false;

export async function restoreWorkspaceBackup(
  manifest: BackupManifest,
  mediaBlobs: Map<string, Blob>,
): Promise<void> {
  if (restoreInProgress) {
    throw new Error("Another workspace restore is already in progress.");
  }

  restoreInProgress = true;

  let replacement: ReturnType<
    typeof objectUrlManager.prepareReplacement
  > | null = null;

  let databaseRestored = false;
  let mediaWritesPaused = false;

  try {
    // ========================================
    // 1. VALIDATE BACKUP PAYLOAD
    // ========================================

    const validationErrors = validateBackupRestorePayload(manifest, mediaBlobs);

    if (validationErrors.length > 0) {
      throw new Error(
        `Backup validation failed:\n${validationErrors.join("\n")}`,
      );
    }

    // ========================================
    // 2. PREPARE LOCAL MEDIA OBJECT URLS
    // ========================================

    const localMedia = manifest.media
      .filter((entry) => entry.record.asset.source === "local")
      .map((entry) => {
        const blob = mediaBlobs.get(entry.id);

        if (!(blob instanceof Blob) || blob.size === 0) {
          throw new Error(`Missing or invalid Blob: ${entry.id}`);
        }

        return {
          mediaId: entry.id,
          blob,
        };
      });

    replacement = objectUrlManager.prepareReplacement(localMedia);

    // ========================================
    // 3. PREPARE RUNTIME DATA
    // ========================================

    const restoredAssets: MediaAsset[] = manifest.media.map((entry) => {
      const asset = structuredClone(entry.record.asset);

      if (asset.source === "local") {
        const url = replacement!.urls.get(entry.id);

        if (!url) {
          throw new Error(`Object URL was not prepared: ${entry.id}`);
        }

        asset.url = url;
      }

      if (!asset.url) {
        throw new Error(`Persistent URL is missing: ${entry.id}`);
      }

      return asset as MediaAsset;
    });

    const restoredGames = manifest.games.map((record) =>
      structuredClone(record.game),
    );

    // ========================================
    // 4. INITIALIZE WORKSPACE
    // ========================================

    await gamePersistenceService.initialize();

    // Stop Game autosave and finish pending writes.
    await gamePersistenceService.pauseAutoSave();

    // Block new Media writes and finish existing writes.
    await mediaPersistenceService.pauseWrites();

    mediaWritesPaused = true;

    // ========================================
    // 5. ATOMIC DATABASE RESTORE
    // ========================================

    await restoreBackupAtomically(manifest, mediaBlobs);

    databaseRestored = true;

    // ========================================
    // 6. COMMIT OBJECT URL REPLACEMENT
    // ========================================

    replacement.commit();

    // ========================================
    // 7. SYNCHRONIZE RUNTIME STORES
    // ========================================

    useMediaStore.setState({
      assets: restoredAssets,
    });

    useGameStore.setState({
      games: restoredGames,
    });

    // ========================================
    // 8. UPDATE PERSISTENCE STATUS
    // ========================================

    usePersistenceStore.getState().markSaved();

    useMediaPersistenceStore.getState().setHydrationStatus("ready");
  } catch (error) {
    if (!databaseRestored) {
      replacement?.rollback();
    }

    if (databaseRestored) {
      throw new Error(
        "Backup data was restored to IndexedDB, but runtime synchronization failed. Reload the workspace to rehydrate the restored data.",
        { cause: error },
      );
    }

    throw error;
  } finally {
    if (mediaWritesPaused) {
      mediaPersistenceService.resumeWrites();
    }

    gamePersistenceService.resumeAutoSave();

    restoreInProgress = false;
  }
}
