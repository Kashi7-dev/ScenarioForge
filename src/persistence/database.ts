import { openDB } from "idb";

import type { IDBPDatabase } from "idb";

import type { ScenarioForgeDB } from "./types";

import {
  DATABASE_NAME,
  DATABASE_VERSION,
  OBJECT_STORES,
  DATABASE_INDEXES,
} from "./constants";

import { PersistenceError, normalizePersistenceError } from "./errors";

type DatabaseConnection = IDBPDatabase<ScenarioForgeDB>;

let databasePromise: Promise<DatabaseConnection> | null = null;

// ==========================================
// SUPPORT DETECTION
// ==========================================

export function isIndexedDBSupported(): boolean {
  return typeof indexedDB !== "undefined";
}

// ==========================================
// OPEN DATABASE
// ==========================================

export function getDatabase(): Promise<DatabaseConnection> {
  if (!isIndexedDBSupported()) {
    return Promise.reject(
      new PersistenceError(
        "DATABASE_UNAVAILABLE",
        "IndexedDB is not available.",
      ),
    );
  }

  if (databasePromise) {
    return databasePromise;
  }

  const pending = openDB<ScenarioForgeDB>(
    DATABASE_NAME,

    DATABASE_VERSION,

    {
      upgrade(db, oldVersion) {
        // ==================================
        // VERSION 1
        // ==================================

        if (oldVersion < 1) {
          const gameStore = db.createObjectStore(OBJECT_STORES.GAMES, {
            keyPath: "id",
          });

          gameStore.createIndex(DATABASE_INDEXES.GAME_UPDATED_AT, "updatedAt");

          const mediaStore = db.createObjectStore(OBJECT_STORES.MEDIA, {
            keyPath: "id",
          });

          mediaStore.createIndex(DATABASE_INDEXES.MEDIA_TYPE, "asset.type");

          mediaStore.createIndex(
            DATABASE_INDEXES.MEDIA_UPDATED_AT,
            "updatedAt",
          );

          db.createObjectStore(OBJECT_STORES.SETTINGS, {
            keyPath: "key",
          });
        }
      },

      blocked() {
        console.warn(
          "[Persistence] Database upgrade is blocked. " +
            "Close other ScenarioForge tabs.",
        );
      },

      blocking() {
        void pending.then(
          (db) => {
            db.close();

            if (databasePromise === pending) {
              databasePromise = null;
            }
          },
          () => undefined,
        );
      },

      terminated() {
        if (databasePromise === pending) {
          databasePromise = null;
        }

        console.warn("[Persistence] Database connection terminated.");
      },
    },
  ).catch((error: unknown) => {
    if (databasePromise === pending) {
      databasePromise = null;
    }

    throw normalizePersistenceError(
      error,
      "DATABASE_OPEN_FAILED",
      "Unable to open ScenarioForge database.",
    );
  });

  databasePromise = pending;

  return pending;
}

// ==========================================
// INITIALIZE DATABASE
// ==========================================

export async function initializeDatabase(): Promise<void> {
  await getDatabase();
}

// ==========================================
// CLOSE DATABASE
// ==========================================

export async function closeDatabase(): Promise<void> {
  const pending = databasePromise;

  if (!pending) {
    return;
  }

  try {
    const db = await pending;

    db.close();
  } finally {
    if (databasePromise === pending) {
      databasePromise = null;
    }
  }
}
