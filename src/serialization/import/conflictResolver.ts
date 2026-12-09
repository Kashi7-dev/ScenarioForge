import type { Game } from "../../types/game";

import type { SerializationResult } from "../types";

import type {
  ImportConflict,
  ImportConflictStrategy,
  ResolvedGameImport,
} from "./types";

// ==========================================
// DETECT CONFLICT
// ==========================================

export function detectImportConflict(
  incomingGame: Game,
  existingGames: readonly Game[],
): ImportConflict {
  const existingGame = existingGames.find(
    (game) => game.id === incomingGame.id,
  );

  return {
    hasConflict: Boolean(existingGame),

    incomingGameId: incomingGame.id,

    ...(existingGame
      ? {
          existingGameTitle: existingGame.title,
        }
      : {}),
  };
}

// ==========================================
// GENERATE UNIQUE GAME ID
// ==========================================

function generateUniqueGameId(existingGames: readonly Game[]): string {
  const existingIds = new Set(existingGames.map((game) => game.id));

  let id: string;

  do {
    id = `game-${crypto.randomUUID()}`;
  } while (existingIds.has(id));

  return id;
}

// ==========================================
// RESOLVE CONFLICT
// ==========================================

export function resolveImportConflict(
  incomingGame: Game,
  existingGames: readonly Game[],
  strategy: ImportConflictStrategy = "reject",
): SerializationResult<ResolvedGameImport> {
  const conflict = detectImportConflict(incomingGame, existingGames);

  // No conflict.

  if (!conflict.hasConflict) {
    return {
      success: true,
      data: {
        game: structuredClone(incomingGame),
        action: "created",
      },
    };
  }

  // Reject duplicate ID.

  if (strategy === "reject") {
    return {
      success: false,
      issues: [
        {
          code: "GAME_ID_CONFLICT",
          message: `A game with ID "${incomingGame.id}" already exists.`,
          path: "game.id",
        },
      ],
    };
  }

  // Create an independent copy.

  if (strategy === "duplicate") {
    const duplicatedGame = structuredClone(incomingGame);

    duplicatedGame.id = generateUniqueGameId(existingGames);

    duplicatedGame.title = `${incomingGame.title.slice(0, 89)} (Imported)`;

    return {
      success: true,
      data: {
        game: duplicatedGame,
        action: "duplicated",
      },
    };
  }

  // Replace existing game.

  if (strategy === "replace") {
    return {
      success: true,
      data: {
        game: structuredClone(incomingGame),
        action: "replaced",
      },
    };
  }

  return {
    success: false,
    issues: [
      {
        code: "IMPORT_FAILED",
        message: "Unsupported conflict resolution strategy.",
      },
    ],
  };
}
