import type { Game } from "../../types/game";

import type { GameRecord } from "../types";

import { getDatabase } from "../database";

import { OBJECT_STORES, DATABASE_INDEXES } from "../constants";

import { PersistenceError, executePersistenceOperation } from "../errors";

function validateGameId(id: string): void {
  if (typeof id !== "string" || id.trim().length === 0) {
    throw new PersistenceError("INVALID_RECORD", "Game ID must not be empty.");
  }
}

export const gameRepository = {
  // ========================================
  // SAVE GAME
  // ========================================

  async save(game: Game): Promise<void> {
    validateGameId(game.id);

    const snapshot = structuredClone(game);

    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        const tx = db.transaction(OBJECT_STORES.GAMES, "readwrite");

        const existing = await tx.store.get(snapshot.id);

        const now = new Date().toISOString();

        const record: GameRecord = {
          id: snapshot.id,

          game: snapshot,

          createdAt: existing?.createdAt ?? now,

          updatedAt: now,
        };

        await tx.store.put(record);

        await tx.done;
      },

      "WRITE_FAILED",

      "Unable to save game.",
    );
  },

  // ========================================
  // GET GAME
  // ========================================

  async getById(gameId: string): Promise<Game | undefined> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        const record = await db.get(OBJECT_STORES.GAMES, gameId);

        return record?.game;
      },

      "READ_FAILED",

      "Unable to read game.",
    );
  },

  // ========================================
  // GET ALL RECORDS
  // ========================================

  async getAllRecords(): Promise<GameRecord[]> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        const records = await db.getAllFromIndex(
          OBJECT_STORES.GAMES,
          DATABASE_INDEXES.GAME_UPDATED_AT,
        );

        return records.reverse();
      },

      "READ_FAILED",

      "Unable to load games.",
    );
  },

  // ========================================
  // GET ALL GAMES
  // ========================================

  async getAll(): Promise<Game[]> {
    const records = await gameRepository.getAllRecords();

    return records.map((record) => record.game);
  },

  // ========================================
  // DELETE GAME
  // ========================================

  async delete(gameId: string): Promise<void> {
    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        await db.delete(OBJECT_STORES.GAMES, gameId);
      },

      "DELETE_FAILED",

      "Unable to delete game.",
    );
  },

  // ========================================
  // COUNT GAMES
  // ========================================

  async count(): Promise<number> {
    return executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        return db.count(OBJECT_STORES.GAMES);
      },

      "READ_FAILED",

      "Unable to count games.",
    );
  },

  // ========================================
  // REPLACE ALL GAMES
  // ========================================

  async replaceAll(games: readonly Game[]): Promise<void> {
    const ids = new Set<string>();

    for (const game of games) {
      validateGameId(game.id);

      if (ids.has(game.id)) {
        throw new PersistenceError(
          "INVALID_RECORD",
          `Duplicate game ID: ${game.id}`,
        );
      }

      ids.add(game.id);
    }

    const snapshots = structuredClone([...games]);

    await executePersistenceOperation(
      async () => {
        const db = await getDatabase();

        const tx = db.transaction(OBJECT_STORES.GAMES, "readwrite");

        const existingRecords = await tx.store.getAll();

        const existingById = new Map(
          existingRecords.map((record) => [record.id, record]),
        );

        const now = new Date().toISOString();

        await tx.store.clear();

        for (const game of snapshots) {
          const existing = existingById.get(game.id);

          const record: GameRecord = {
            id: game.id,

            game,

            createdAt: existing?.createdAt ?? now,

            updatedAt: now,
          };

          await tx.store.put(record);
        }

        await tx.done;
      },

      "WRITE_FAILED",

      "Unable to replace game collection.",
    );
  },
};
