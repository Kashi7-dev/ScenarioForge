import type { Game, GameMedia } from "../../../types/game";

import type { MediaAsset } from "../../../admin/types/media";

import {
  buildMediaRecoveryIndex,
  resolveMediaReference,
} from "./mediaReferenceResolver";

import type {
  RecoveryIssue,
  RecoverySummary,
  WorkspaceRecoveryResult,
} from "./types";

export function recoverWorkspaceMedia(
  games: readonly Game[],
  assets: readonly MediaAsset[],
): WorkspaceRecoveryResult {
  const index = buildMediaRecoveryIndex(assets);

  const issues: RecoveryIssue[] = [];

  const summary: RecoverySummary = {
    totalGames: games.length,
    changedGames: 0,
    totalReferences: 0,
    recovered: 0,
    unchanged: 0,
    missing: 0,
    invalid: 0,
  };

  // ========================================
  // RECOVER INDIVIDUAL REFERENCE
  // ========================================

  function recoverReference(
    gameId: string,
    nodeId: string,
    nodeType: "scene" | "ending",
    media: GameMedia,
  ): GameMedia {
    summary.totalReferences++;

    const result = resolveMediaReference(media, index);

    summary[result.status]++;

    if (result.code && result.message) {
      issues.push({
        code: result.code,

        gameId,

        nodeId,

        nodeType,

        ...(media.mediaId ? { mediaId: media.mediaId } : {}),

        message: result.message,
      });
    }

    return result.media;
  }

  // ========================================
  // RECOVER ALL GAMES
  // ========================================

  const recoveredGames = games.map((game) => {
    let changed = false;

    const scenes = game.scenes.map((scene) => {
      if (!scene.media) {
        return scene;
      }

      const media = recoverReference(game.id, scene.id, "scene", scene.media);

      if (media === scene.media) {
        return scene;
      }

      changed = true;

      return {
        ...scene,
        media,
      };
    });

    const endings = game.endings.map((ending) => {
      if (!ending.media) {
        return ending;
      }

      const media = recoverReference(
        game.id,
        ending.id,
        "ending",
        ending.media,
      );

      if (media === ending.media) {
        return ending;
      }

      changed = true;

      return {
        ...ending,
        media,
      };
    });

    if (!changed) {
      return game;
    }

    summary.changedGames++;

    return {
      ...game,
      scenes,
      endings,
    };
  });

  return {
    games: recoveredGames,

    issues,

    summary,

    recoveredAt: new Date().toISOString(),
  };
}
