import { useGameStore } from "../stores/useGameStore";

import { prepareGameImport } from "../../serialization/import/gameImporter";

import {
  detectImportConflict,
  resolveImportConflict,
} from "../../serialization/import/conflictResolver";

import type { SerializationResult } from "../../serialization/types";

import type {
  GameImportPreview,
  ImportConflict,
  ImportConflictStrategy,
  GameImportCommitResult,
} from "../../serialization/import/types";

// ==========================================
// CHECK CURRENT STORE CONFLICT
// ==========================================

export function getGameImportConflict(
  preview: GameImportPreview,
): ImportConflict {
  const games = useGameStore.getState().games;

  return detectImportConflict(preview.document.game, games);
}

// ==========================================
// COMMIT GAME IMPORT
// ==========================================

export function commitGameImport(
  preview: GameImportPreview,
  strategy: ImportConflictStrategy = "reject",
): SerializationResult<GameImportCommitResult> {
  try {
    // STEP 1: Revalidate the preview.

    const checked = prepareGameImport(
      JSON.stringify(preview.document),
      preview.filename,
      {
        mode: preview.mode,
      },
    );

    if (!checked.success) {
      return checked;
    }

    // STEP 2: Read latest store state.

    const existingGames = useGameStore.getState().games;

    // STEP 3: Resolve conflict.

    const resolved = resolveImportConflict(
      checked.data.document.game,
      existingGames,
      strategy,
    );

    if (!resolved.success) {
      return resolved;
    }

    const { game, action } = resolved.data;

    // STEP 4: Validate the final game
    // after conflict resolution.

    const finalCheck = prepareGameImport(
      JSON.stringify({
        ...checked.data.document,
        game,
      }),
      preview.filename,
      {
        mode: preview.mode,
      },
    );

    if (!finalCheck.success) {
      return finalCheck;
    }

    const finalGame = finalCheck.data.document.game;

    // STEP 5: Prepare next state.

    const nextGames =
      action === "replaced"
        ? existingGames.map((existingGame) =>
            existingGame.id === finalGame.id ? finalGame : existingGame,
          )
        : [...existingGames, finalGame];

    // STEP 6: Commit in one store update.

    useGameStore.setState({
      games: nextGames,
    });

    return {
      success: true,
      data: {
        gameId: finalGame.id,
        gameTitle: finalGame.title,
        action,
      },
    };
  } catch (error) {
    return {
      success: false,
      issues: [
        {
          code: "IMPORT_COMMIT_FAILED",
          message:
            error instanceof Error
              ? error.message
              : "Unable to commit the imported game.",
        },
      ],
    };
  }
}
