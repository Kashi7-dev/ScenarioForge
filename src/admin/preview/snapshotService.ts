import type { Game } from "../../types/game";

import { gameSchema } from "../../serialization";

import { PREVIEW_CONFIG } from "./constants";

import type { GameSnapshot, PreviewResult } from "./types";

/**
 * Create an isolated snapshot of a game.
 *
 * The original game must never be modified.
 */
export function createGameSnapshot(game: Game): PreviewResult<GameSnapshot> {
  try {
    const parsed = gameSchema.safeParse(game);

    if (!parsed.success) {
      return {
        success: false,

        issues: parsed.error.issues.map((issue) => ({
          code: "INVALID_GAME_SCHEMA",

          message: issue.message,

          path: issue.path.map(String).join("."),
        })),
      };
    }

    const clonedGame = structuredClone(parsed.data);

    const snapshot: GameSnapshot = {
      snapshotId: PREVIEW_CONFIG.SNAPSHOT_ID_PREFIX + crypto.randomUUID(),

      sourceGameId: game.id,

      createdAt: new Date().toISOString(),

      game: clonedGame,
    };

    return {
      success: true,
      data: snapshot,
    };
  } catch (error) {
    return {
      success: false,

      issues: [
        {
          code: "SNAPSHOT_FAILED",

          message:
            error instanceof Error
              ? error.message
              : "Unable to create game snapshot.",
        },
      ],
    };
  }
}

/**
 * Create a fresh runtime copy from a snapshot.
 */
export function cloneSnapshotGame(snapshot: GameSnapshot): Game {
  return structuredClone(snapshot.game);
}

/**
 * Compare the current saved game with a snapshot.
 */
export function isSnapshotStale(
  snapshot: GameSnapshot,
  currentGame: Game | undefined,
): boolean {
  if (!currentGame) {
    return true;
  }

  if (snapshot.sourceGameId !== currentGame.id) {
    return true;
  }

  const parsed = gameSchema.safeParse(currentGame);

  if (!parsed.success) {
    return true;
  }

  return JSON.stringify(snapshot.game) !== JSON.stringify(parsed.data);
}
