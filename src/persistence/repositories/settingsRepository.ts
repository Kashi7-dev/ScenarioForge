import { getDatabase } from "../database";

import { OBJECT_STORES } from "../constants";

import { PersistenceError, executePersistenceOperation } from "../errors";

export const settingsRepository = {
  // ========================================
  // SAVE SETTING
  // ========================================

  async set(key: string, value: unknown): Promise<void> {
    if (!key.trim()) {
      throw new PersistenceError(
        "INVALID_RECORD",
        "Setting key must not be empty.",
      );
    }

    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        await db.put(OBJECT_STORES.SETTINGS, {
          key,

          value,

          updatedAt: new Date().toISOString(),
        });
      },

      "WRITE_FAILED",

      "Unable to save setting.",
    );
  },

  // ========================================
  // GET SETTING
  // ========================================

  async get(key: string): Promise<unknown> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        const record = await db.get(OBJECT_STORES.SETTINGS, key);

        return record?.value;
      },

      "READ_FAILED",

      "Unable to read setting.",
    );
  },

  // ========================================
  // DELETE SETTING
  // ========================================

  async delete(key: string): Promise<void> {
    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        await db.delete(OBJECT_STORES.SETTINGS, key);
      },

      "DELETE_FAILED",

      "Unable to delete setting.",
    );
  },
};
