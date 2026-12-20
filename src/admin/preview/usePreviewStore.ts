import { create } from "zustand";

import type { Game } from "../../types/game";

import { useGameStore } from "../stores/useGameStore";

import { DEFAULT_PREVIEW_OPTIONS } from "./constants";

import {
  createPreviewSession,
  createPreviewRuntimeGame,
  startPreviewSession,
  restartPreviewSession,
  finishPreviewSession,
  failPreviewSession,
} from "./previewSessionService";

import { isSnapshotStale } from "./snapshotService";

import type {
  PreviewOptions,
  PreviewSession,
  PreviewIssue,
  PreviewResult,
} from "./types";

interface PreviewStore {
  session: PreviewSession | null;

  issues: PreviewIssue[];

  openPreview: (
    gameId: string,
    options?: PreviewOptions,
  ) => PreviewResult<PreviewSession>;

  openPreviewFromGame: (
    game: Game,
    options?: PreviewOptions,
  ) => PreviewResult<PreviewSession>;

  startPreview: (sessionId: string) => void;

  restartPreview: (sessionId: string) => void;

  finishPreview: (sessionId: string) => void;

  failPreview: (sessionId: string, message: string) => void;

  refreshPreview: () => PreviewResult<PreviewSession>;

  closePreview: () => void;

  getRuntimeGame: () => Game | null;

  isStale: () => boolean;

  clearIssues: () => void;
}

export const usePreviewStore = create<PreviewStore>((set, get) => ({
  session: null,

  issues: [],

  // ======================================
  // OPEN PREVIEW FROM SAVED GAME
  // ======================================

  openPreview: (gameId, options = DEFAULT_PREVIEW_OPTIONS) => {
    const game = useGameStore
      .getState()
      .games.find((item) => item.id === gameId);

    if (!game) {
      const issues: PreviewIssue[] = [
        {
          code: "GAME_NOT_FOUND",
          message: `Game "${gameId}" was not found.`,
        },
      ];

      set({ issues });

      return {
        success: false,
        issues,
      };
    }

    return get().openPreviewFromGame(game, options);
  },

  // ======================================
  // OPEN PREVIEW FROM GAME SNAPSHOT
  // ======================================

  openPreviewFromGame: (game, options = DEFAULT_PREVIEW_OPTIONS) => {
    const result = createPreviewSession(game, options);

    if (!result.success) {
      set({
        issues: result.issues,
      });

      return result;
    }

    set({
      session: result.data,
      issues: [],
    });

    return result;
  },

  // ======================================
  // START PREVIEW
  // ======================================

  startPreview: (sessionId) => {
    const session = get().session;

    if (!session || session.id !== sessionId) {
      return;
    }

    const result = startPreviewSession(session);

    if (!result.success) {
      set({
        issues: result.issues,
      });

      return;
    }

    set({
      session: result.data,
      issues: [],
    });
  },

  // ======================================
  // RESTART PREVIEW
  // ======================================

  restartPreview: (sessionId) => {
    const session = get().session;

    if (!session || session.id !== sessionId) {
      return;
    }

    set({
      session: restartPreviewSession(session),
      issues: [],
    });
  },

  // ======================================
  // FINISH PREVIEW
  // ======================================

  finishPreview: (sessionId) => {
    const session = get().session;

    if (!session || session.id !== sessionId) {
      return;
    }

    const result = finishPreviewSession(session);

    if (!result.success) {
      set({
        issues: result.issues,
      });

      return;
    }

    set({
      session: result.data,
      issues: [],
    });
  },

  // ======================================
  // FAIL PREVIEW
  // ======================================

  failPreview: (sessionId, message) => {
    const session = get().session;

    if (!session || session.id !== sessionId) {
      return;
    }

    set({
      session: failPreviewSession(session, message),
    });
  },

  // ======================================
  // REFRESH PREVIEW
  // ======================================

  refreshPreview: () => {
    const session = get().session;

    if (!session) {
      const issues: PreviewIssue[] = [
        {
          code: "SESSION_NOT_FOUND",
          message: "No preview session is available.",
        },
      ];

      set({ issues });

      return {
        success: false,
        issues,
      };
    }

    const currentGame = useGameStore
      .getState()
      .games.find((game) => game.id === session.snapshot.sourceGameId);

    const usesOriginalStart =
      session.startSceneId === session.snapshot.game.startSceneId;

    return get().openPreview(session.snapshot.sourceGameId, {
      mode: session.mode,

      startSceneId: usesOriginalStart
        ? currentGame?.startSceneId
        : session.startSceneId,
    });
  },

  // ======================================
  // CLOSE PREVIEW
  // ======================================

  closePreview: () => {
    set({
      session: null,
      issues: [],
    });
  },

  // ======================================
  // RUNTIME GAME
  // ======================================

  getRuntimeGame: () => {
    const session = get().session;

    if (!session) {
      return null;
    }

    return createPreviewRuntimeGame(session);
  },

  // ======================================
  // STALE SNAPSHOT DETECTION
  // ======================================

  isStale: () => {
    const session = get().session;

    if (!session) {
      return false;
    }

    const currentGame = useGameStore
      .getState()
      .games.find((game) => game.id === session.snapshot.sourceGameId);

    return isSnapshotStale(session.snapshot, currentGame);
  },

  // ======================================
  // CLEAR ISSUES
  // ======================================

  clearIssues: () => {
    set({
      issues: [],
    });
  },
}));
