import { useState } from "react";

import type { Game } from "../../types/game";

import { validateGameDetailed } from "../../validation";

import type { ValidationEngineResult } from "../../validation";

// ==========================================
// VALIDATION SNAPSHOT
// ==========================================

interface ValidationSnapshot {
  game: Game;
  result: ValidationEngineResult;
}

export type GameValidationStatus =
  | "idle"
  | "valid"
  | "invalid"
  | "incomplete"
  | "stale"
  | "failed";

// ==========================================
// VALIDATION HOOK
// ==========================================

export default function useGameValidation(game: Game) {
  const [snapshot, setSnapshot] = useState<ValidationSnapshot | null>(null);

  const [error, setError] = useState<string | null>(null);

  const result = snapshot?.result ?? null;

  const isStale = snapshot !== null && snapshot.game !== game;

  const canPublish = !error && !isStale && result?.report.canPublish === true;

  let status: GameValidationStatus = "idle";

  if (error) {
    status = "failed";
  } else if (result && isStale) {
    status = "stale";
  } else if (result) {
    if (!result.report.isValid) {
      status = "invalid";
    } else if (!result.isComplete) {
      status = "incomplete";
    } else {
      status = "valid";
    }
  }

  // ========================================
  // RUN VALIDATION
  // ========================================

  function runValidation(): void {
    setError(null);

    try {
      const nextResult = validateGameDetailed(game);

      setSnapshot({
        game,
        result: nextResult,
      });
    } catch (err) {
      setSnapshot(null);

      setError(err instanceof Error ? err.message : "Game validation failed.");
    }
  }

  // ========================================
  // RESET VALIDATION
  // ========================================

  function resetValidation(): void {
    setSnapshot(null);
    setError(null);
  }

  return {
    result,
    error,
    status,
    isStale,
    canPublish,
    runValidation,
    resetValidation,
  };
}
