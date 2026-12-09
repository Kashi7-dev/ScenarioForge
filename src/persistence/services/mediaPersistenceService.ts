import type { MediaAsset } from "../../admin/types/media";

import { initializeDatabase } from "../database";

import { mediaRepository } from "../repositories/mediaRepository";

import { mediaBinaryService } from "./mediaBinaryService";

import { objectUrlManager } from "./objectUrlManager";

import { mediaWriteQueue } from "./mediaWriteQueue";

import { useMediaPersistenceStore } from "../stores/useMediaPersistenceStore";

class MediaPersistenceService {
  private hydrationPromise: Promise<MediaAsset[]> | null = null;

  // ========================================
  // ERROR HANDLING
  // ========================================

  private getErrorMessage(error: unknown): string {
    return error instanceof Error
      ? error.message
      : "An unexpected media storage error occurred.";
  }

  // ========================================
  // EXECUTE WRITE OPERATION
  // ========================================

  private executeWrite<T>(operation: () => Promise<T>): Promise<T> {
    useMediaPersistenceStore.getState().beginOperation();

    return mediaWriteQueue.enqueue(async () => {
      try {
        const result = await operation();

        useMediaPersistenceStore.getState().completeOperation();

        return result;
      } catch (error) {
        useMediaPersistenceStore
          .getState()
          .failOperation(this.getErrorMessage(error));

        throw error;
      }
    });
  }

  // ========================================
  // HYDRATION
  // ========================================

  hydrate(): Promise<MediaAsset[]> {
    if (this.hydrationPromise) {
      return this.hydrationPromise;
    }

    useMediaPersistenceStore.getState().setHydrationStatus("loading");

    this.hydrationPromise = mediaWriteQueue
      .enqueue(async () => {
        try {
          await initializeDatabase();

          const assets = await mediaBinaryService.loadAllAssets();

          useMediaPersistenceStore.getState().setHydrationStatus("ready");

          return assets;
        } catch (error) {
          useMediaPersistenceStore
            .getState()
            .setHydrationStatus("error", this.getErrorMessage(error));

          throw error;
        }
      })
      .finally(() => {
        this.hydrationPromise = null;
      });

    return this.hydrationPromise;
  }

  // ========================================
  // SAVE NEW LOCAL MEDIA
  // ========================================

  saveLocalAsset(asset: MediaAsset, blob: Blob): Promise<void> {
    const snapshot = structuredClone(asset);

    return this.executeWrite(async () => {
      if (snapshot.source !== "local") {
        throw new Error("Expected a local media asset.");
      }

      if (await mediaRepository.getById(snapshot.id)) {
        throw new Error(`Media ID already exists: ${snapshot.id}`);
      }

      const managedUrl = objectUrlManager.get(snapshot.id);

      const managedBlob = objectUrlManager.getBlob(snapshot.id);

      if (managedUrl !== snapshot.url || managedBlob !== blob) {
        throw new Error("Media Object URL is not managed correctly.");
      }

      await mediaBinaryService.saveAsset(snapshot, blob);
    });
  }

  // ========================================
  // SAVE REMOTE OR PUBLIC MEDIA
  // ========================================

  saveUrlAsset(asset: MediaAsset): Promise<void> {
    const snapshot = structuredClone(asset);

    return this.executeWrite(async () => {
      if (snapshot.source !== "remote" && snapshot.source !== "public") {
        throw new Error("Expected remote or public media.");
      }

      if (await mediaRepository.getById(snapshot.id)) {
        throw new Error(`Media ID already exists: ${snapshot.id}`);
      }

      await mediaBinaryService.saveAsset(snapshot);
    });
  }

  // ========================================
  // RENAME MEDIA
  // ========================================

  renameAsset(mediaId: string, name: string): Promise<void> {
    return this.executeWrite(async () => {
      await mediaRepository.rename(mediaId, name);
    });
  }

  // ========================================
  // DELETE MEDIA
  // ========================================

  deleteAsset(mediaId: string): Promise<void> {
    return this.executeWrite(async () => {
      const existing = await mediaRepository.getById(mediaId);

      if (!existing) {
        throw new Error(`Media asset not found: ${mediaId}`);
      }

      await mediaRepository.delete(mediaId);
    });
  }

  // ========================================
  // ========================================
  // FLUSH AND WRITE COORDINATION
  // ========================================

  async flush(): Promise<void> {
    await mediaWriteQueue.flush();
  }

  async pauseWrites(): Promise<void> {
    await mediaWriteQueue.pauseAndFlush();
  }

  resumeWrites(): void {
    mediaWriteQueue.resume();
  }

  // ========================================
  // DIAGNOSTICS
  // ========================================

  getPendingCount(): number {
    return mediaWriteQueue.getPendingCount();
  }

  async getStorageSummary() {
    return mediaBinaryService.getStorageSummary();
  }
}

export const mediaPersistenceService = new MediaPersistenceService();
