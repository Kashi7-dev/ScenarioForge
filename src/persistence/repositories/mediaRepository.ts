import type { MediaRecord } from "../types";

import { getDatabase } from "../database";

import { OBJECT_STORES, DATABASE_INDEXES } from "../constants";

import { PersistenceError, executePersistenceOperation } from "../errors";

// ==========================================
// RECORD VALIDATION
// ==========================================

function validateMediaRecord(record: MediaRecord): void {
  if (!record.id.trim() || record.id !== record.asset.id) {
    throw new PersistenceError("INVALID_RECORD", "Invalid media record ID.");
  }

  if (record.asset.source === "local") {
    if (!(record.blob instanceof Blob) || record.blob.size === 0) {
      throw new PersistenceError(
        "INVALID_RECORD",
        "Local media requires a non-empty Blob.",
      );
    }

    if (record.asset.url !== undefined) {
      throw new PersistenceError(
        "INVALID_RECORD",
        "Local media must not persist an Object URL.",
      );
    }
  } else {
    const url = record.asset.url;

    if (!url || url.toLowerCase().startsWith("blob:")) {
      throw new PersistenceError(
        "INVALID_RECORD",
        "Remote or public media requires a persistent URL.",
      );
    }
  }
}

export const mediaRepository = {
  // ========================================
  // SAVE MEDIA
  // ========================================

  async save(record: MediaRecord): Promise<void> {
    validateMediaRecord(record);

    const snapshot = structuredClone(record);

    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        await db.put(OBJECT_STORES.MEDIA, {
          ...snapshot,

          updatedAt: new Date().toISOString(),
        });
      },

      "WRITE_FAILED",

      "Unable to save media.",
    );
  },

  // ========================================
  // GET MEDIA
  // ========================================

  async getById(mediaId: string): Promise<MediaRecord | undefined> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        return db.get(OBJECT_STORES.MEDIA, mediaId);
      },

      "READ_FAILED",

      "Unable to load media.",
    );
  },

  // ========================================
  // GET ALL MEDIA
  // ========================================

  async getAll(): Promise<MediaRecord[]> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        return db.getAll(OBJECT_STORES.MEDIA);
      },

      "READ_FAILED",

      "Unable to load media collection.",
    );
  },

  // ========================================
  // FILTER BY MEDIA TYPE
  // ========================================

  async getByType(type: "image" | "video"): Promise<MediaRecord[]> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        return db.getAllFromIndex(
          OBJECT_STORES.MEDIA,
          DATABASE_INDEXES.MEDIA_TYPE,
          type,
        );
      },

      "READ_FAILED",

      "Unable to query media by type.",
    );
  },

  // ========================================
  // DELETE MEDIA
  // ========================================

  async delete(mediaId: string): Promise<void> {
    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        await db.delete(OBJECT_STORES.MEDIA, mediaId);
      },

      "DELETE_FAILED",

      "Unable to delete media.",
    );
  },

  async rename(mediaId: string, name: string): Promise<void> {
    const normalizedName = name.trim();

    if (!normalizedName || normalizedName.length > 100) {
      throw new PersistenceError(
        "INVALID_RECORD",
        "Media name must contain 1–100 characters.",
      );
    }

    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        const tx = db.transaction(OBJECT_STORES.MEDIA, "readwrite");

        try {
          const record = await tx.store.get(mediaId);

          if (!record) {
            throw new PersistenceError(
              "INVALID_RECORD",
              `Media not found: ${mediaId}`,
            );
          }

          await tx.store.put({
            ...record,

            asset: {
              ...record.asset,
              name: normalizedName,
            },

            updatedAt: new Date().toISOString(),
          });

          await tx.done;
        } catch (error) {
          try {
            tx.abort();
          } catch {
            // Transaction already closed.
          }

          await tx.done.catch(() => undefined);

          throw error;
        }
      },

      "WRITE_FAILED",

      "Unable to rename media.",
    );
  },

  // ========================================
  // COUNT MEDIA
  // ========================================

  async count(): Promise<number> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        return db.count(OBJECT_STORES.MEDIA);
      },

      "READ_FAILED",

      "Unable to count media.",
    );
  },
};
