import type { Game } from "../../types/game";

import type { ValidationReport } from "../../validation";

export type PreviewMode = "draft" | "validated";

export type PreviewStatus = "idle" | "running" | "finished" | "error";

export interface GameSnapshot {
  snapshotId: string;

  sourceGameId: string;

  createdAt: string;

  game: Game;
}

export interface PreviewOptions {
  mode: PreviewMode;

  startSceneId?: string;
}

export interface PreviewSession {
  id: string;

  snapshot: GameSnapshot;

  mode: PreviewMode;

  status: PreviewStatus;

  startSceneId: string;

  startedAt: string;

  endedAt: string | null;

  restartCount: number;

  validationReport: ValidationReport;

  error: string | null;
}

export type PreviewErrorCode =
  | "GAME_NOT_FOUND"
  | "INVALID_GAME_SCHEMA"
  | "INVALID_START_SCENE"
  | "VALIDATION_FAILED"
  | "SNAPSHOT_FAILED"
  | "SESSION_NOT_FOUND"
  | "INVALID_SESSION_STATE"
  | "SESSION_CREATION_FAILED";

export interface PreviewIssue {
  code: PreviewErrorCode;

  message: string;

  path?: string;
}

export type PreviewResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      issues: PreviewIssue[];
    };
