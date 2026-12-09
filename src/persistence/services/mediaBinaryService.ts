import type { MediaAsset } from "../../admin/types/media";

import type { MediaRecord, PersistentMediaAsset } from "../types";

import { mediaRepository } from "../repositories/mediaRepository";

import { objectUrlManager } from "./objectUrlManager";

class MediaBinaryService {
  // ========================================
  // CREATE PERSISTENT RECORD
  // ========================================

  createRecord(asset: MediaAsset, blob?: Blob): MediaRecord {
    const { url, ...metadata } = asset;

    if (asset.source === "local") {
      const binary = blob ?? objectUrlManager.getBlob(asset.id);

      if (!(binary instanceof Blob) || binary.size === 0) {
        throw new Error(`Missing binary data for media: ${asset.name}`);
      }

      const persistentAsset: PersistentMediaAsset = {
        ...metadata,
        size: binary.size,
      };

      return {
        id: asset.id,
        asset: persistentAsset,
        blob: binary,
        updatedAt: new Date().toISOString(),
      };
    }

    if (!url.trim() || url.startsWith("blob:")) {
      throw new Error(`Invalid persistent URL for media: ${asset.name}`);
    }

    return {
      id: asset.id,

      asset: {
        ...metadata,
        url,
      },

      updatedAt: new Date().toISOString(),
    };
  }

  // ========================================
  // SAVE MEDIA
  // ========================================

  async saveAsset(asset: MediaAsset, blob?: Blob): Promise<void> {
    const record = this.createRecord(asset, blob);

    await mediaRepository.save(record);
  }

  // ========================================
  // RESTORE RUNTIME ASSET
  // ========================================

  restoreAsset(record: MediaRecord): MediaAsset {
    const asset = record.asset;

    if (record.id !== asset.id) {
      throw new Error("Media record ID mismatch.");
    }

    if (asset.source === "local") {
      const blob = record.blob;

      if (!(blob instanceof Blob) || blob.size === 0) {
        throw new Error(`Missing Blob for media: ${asset.name}`);
      }

      const url =
        objectUrlManager.get(asset.id) ??
        objectUrlManager.create(asset.id, blob);

      return {
        ...asset,
        url,
        size: blob.size,
      };
    }

    if (!asset.url || asset.url.startsWith("blob:")) {
      throw new Error(`Invalid stored URL for media: ${asset.name}`);
    }

    return {
      ...asset,
      url: asset.url,
    };
  }

  // ========================================
  // LOAD SINGLE MEDIA
  // ========================================

  async loadAsset(mediaId: string): Promise<MediaAsset | null> {
    const record = await mediaRepository.getById(mediaId);

    if (!record) {
      return null;
    }

    return this.restoreAsset(record);
  }

  // ========================================
  // LOAD ALL MEDIA
  // ========================================

  async loadAllAssets(): Promise<MediaAsset[]> {
    const records = await mediaRepository.getAll();

    const restored: MediaAsset[] = [];

    const createdIds: string[] = [];

    try {
      for (const record of records) {
        const alreadyManaged = objectUrlManager.has(record.id);

        const asset = this.restoreAsset(record);

        restored.push(asset);

        if (asset.source === "local" && !alreadyManaged) {
          createdIds.push(asset.id);
        }
      }

      return restored;
    } catch (error) {
      for (const id of createdIds) {
        objectUrlManager.revoke(id);
      }

      throw error;
    }
  }

  // ========================================
  // STORAGE DIAGNOSTICS
  // ========================================

  async getStorageSummary() {
    const records = await mediaRepository.getAll();

    let localCount = 0;
    let remoteCount = 0;
    let publicCount = 0;
    let totalBytes = 0;

    for (const record of records) {
      switch (record.asset.source) {
        case "local":
          localCount++;
          break;

        case "remote":
          remoteCount++;
          break;

        case "public":
          publicCount++;
          break;
      }

      totalBytes += record.blob?.size ?? 0;
    }

    return {
      totalAssets: records.length,
      localCount,
      remoteCount,
      publicCount,
      totalBytes,
    };
  }
}

export const mediaBinaryService = new MediaBinaryService();
