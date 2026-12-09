import type { Game } from "../../types/game";

import { validateGameDetailed } from "../../validation";

import { DEFAULT_PREVIEW_OPTIONS, PREVIEW_CONFIG } from "./constants";

import { createGameSnapshot, cloneSnapshotGame } from "./snapshotService";

import type { PreviewOptions, PreviewSession, PreviewResult } from "./types";

// ==========================================
// CREATE SESSION
// ==========================================

export function createPreviewSession(
  game: Game,

  options: PreviewOptions = DEFAULT_PREVIEW_OPTIONS,
): PreviewResult<PreviewSession> {
  try {
    const snapshotResult = createGameSnapshot(game);

    if (!snapshotResult.success) {
      return snapshotResult;
    }

    const snapshot = snapshotResult.data;

    const startSceneId = options.startSceneId ?? snapshot.game.startSceneId;

    const startSceneExists = snapshot.game.scenes.some(
      (scene) => scene.id === startSceneId,
    );

    if (!startSceneId.trim() || !startSceneExists) {
      return {
        success: false,

        issues: [
          {
            code: "INVALID_START_SCENE",

            message: "Preview requires a valid start scene.",
          },
        ],
      };
    }

    const validation = validateGameDetailed(snapshot.game);

    if (options.mode === "validated" && !validation.report.canPublish) {
      return {
        success: false,

        issues: [
          {
            code: "VALIDATION_FAILED",

            message: "The game did not pass all required validation checks.",
          },
        ],
      };
    }

    const session: PreviewSession = {
      id: PREVIEW_CONFIG.SESSION_ID_PREFIX + crypto.randomUUID(),

      snapshot,

      mode: options.mode,

      status: "idle",

      startSceneId,

      startedAt: new Date().toISOString(),

      endedAt: null,

      restartCount: 0,

      validationReport: validation.report,

      error: null,
    };

    return {
      success: true,
      data: session,
    };
  } catch (error) {
    return {
      success: false,

      issues: [
        {
          code: "SESSION_CREATION_FAILED",

          message:
            error instanceof Error
              ? error.message
              : "Unable to create preview session.",
        },
      ],
    };
  }
}

// ==========================================
// PREPARE RUNTIME GAME
// ==========================================

export function createPreviewRuntimeGame(session: PreviewSession): Game {
  const runtimeGame = cloneSnapshotGame(session.snapshot);

  runtimeGame.startSceneId = session.startSceneId;

  return runtimeGame;
}

// ==========================================
// START SESSION
// ==========================================

export function startPreviewSession(
  session: PreviewSession,
): PreviewResult<PreviewSession> {
  if (session.status !== "idle") {
    return {
      success: false,

      issues: [
        {
          code: "INVALID_SESSION_STATE",

          message: "Only an idle session can be started.",
        },
      ],
    };
  }

  return {
    success: true,

    data: {
      ...session,

      status: "running",

      startedAt: new Date().toISOString(),

      endedAt: null,

      error: null,
    },
  };
}

// ==========================================
// RESTART SESSION
// ==========================================

export function restartPreviewSession(session: PreviewSession): PreviewSession {
  return {
    ...session,

    status: "running",

    startedAt: new Date().toISOString(),

    endedAt: null,

    restartCount: session.restartCount + 1,

    error: null,
  };
}

// ==========================================
// FINISH SESSION
// ==========================================

export function finishPreviewSession(
  session: PreviewSession,
): PreviewResult<PreviewSession> {
  if (session.status !== "running") {
    return {
      success: false,

      issues: [
        {
          code: "INVALID_SESSION_STATE",

          message: "Only a running session can be finished.",
        },
      ],
    };
  }

  return {
    success: true,

    data: {
      ...session,

      status: "finished",

      endedAt: new Date().toISOString(),
    },
  };
}

// ==========================================
// ERROR STATE
// ==========================================

export function failPreviewSession(
  session: PreviewSession,

  message: string,
): PreviewSession {
  return {
    ...session,

    status: "error",

    error: message,

    endedAt: new Date().toISOString(),
  };
}
