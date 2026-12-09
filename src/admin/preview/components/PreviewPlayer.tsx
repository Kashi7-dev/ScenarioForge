import { useCallback, useEffect, useState } from "react";

import GamePlayer from "../../../components/GamePlayer";

import { createPreviewRuntimeGame } from "../previewSessionService";

import { usePreviewStore } from "../usePreviewStore";

import { useRuntimeDebugStore } from "../debug/useRuntimeDebugStore";

import type { RuntimeStateInput } from "../debug/types";

import type { PreviewSession } from "../types";

import PreviewErrorBoundary from "./PreviewErrorBoundary";

interface PreviewPlayerProps {
  session: PreviewSession;
}

// ==========================================
// RUNTIME COMPONENT
// ==========================================

function PreviewRuntime({ session }: PreviewPlayerProps) {
  const [runtimeGame] = useState(() => createPreviewRuntimeGame(session));

  const finishPreview = usePreviewStore((state) => state.finishPreview);

  const restartPreview = usePreviewStore((state) => state.restartPreview);

  const recordState = useRuntimeDebugStore((state) => state.recordState);

  const attemptKey = `${session.id}:${session.restartCount}`;

  // ========================================
  // ATTEMPT PROTECTION
  // ========================================

  const isCurrentAttempt = useCallback(() => {
    const current = usePreviewStore.getState().session;

    return (
      current?.id === session.id &&
      current.restartCount === session.restartCount
    );
  }, [session.id, session.restartCount]);

  // ========================================
  // STATE OBSERVER
  // ========================================

  const handleStateChange = useCallback(
    (state: RuntimeStateInput) => {
      if (!isCurrentAttempt()) {
        return;
      }

      recordState(attemptKey, state);
    },
    [isCurrentAttempt, recordState, attemptKey],
  );

  // ========================================
  // ENDING DETECTION
  // ========================================

  const handleFinished = useCallback(() => {
    if (!isCurrentAttempt()) {
      return;
    }

    const current = usePreviewStore.getState().session;

    if (current?.status === "running") {
      finishPreview(session.id);
    }
  }, [isCurrentAttempt, finishPreview, session.id]);

  // ========================================
  // RESTART
  // ========================================

  const handleRestart = useCallback(() => {
    if (!isCurrentAttempt()) {
      return;
    }

    restartPreview(session.id);
  }, [isCurrentAttempt, restartPreview, session.id]);

  return (
    <GamePlayer
      game={runtimeGame}
      onFinished={handleFinished}
      onRestart={handleRestart}
      onStateChange={handleStateChange}
    />
  );
}

// ==========================================
// PREVIEW PLAYER
// ==========================================

export default function PreviewPlayer({ session }: PreviewPlayerProps) {
  const restartPreview = usePreviewStore((state) => state.restartPreview);

  const failPreview = usePreviewStore((state) => state.failPreview);

  const attemptKey = `${session.id}:${session.restartCount}`;

  // Release debug data when this attempt
  // is no longer mounted.

  useEffect(() => {
    return () => {
      useRuntimeDebugStore.getState().reset(attemptKey);
    };
  }, [attemptKey]);

  function isCurrentAttempt() {
    const current = usePreviewStore.getState().session;

    return (
      current?.id === session.id &&
      current.restartCount === session.restartCount
    );
  }

  function handleError(message: string) {
    if (!isCurrentAttempt()) {
      return;
    }

    failPreview(session.id, message);
  }

  function handleRestart() {
    if (!isCurrentAttempt()) {
      return;
    }

    restartPreview(session.id);
  }

  if (session.status === "idle") {
    return (
      <div className="sf-preview-placeholder">
        <p>Preview session has not started.</p>
      </div>
    );
  }

  return (
    <div className="sf-preview-player">
      <PreviewErrorBoundary
        key={attemptKey}
        onError={handleError}
        onRestart={handleRestart}
      >
        <PreviewRuntime session={session} />
      </PreviewErrorBoundary>
    </div>
  );
}
