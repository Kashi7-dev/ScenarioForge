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
// ========================================
// DEVICE SIMULATOR
// ========================================

export type SimulatorDevice = "mobile" | "mobile-large" | "tablet" | "desktop";

export type SimulatorOrientation = "portrait" | "landscape";

export interface SimulatorDeviceConfig {
  id: SimulatorDevice;
  name: string;
  width: number;
  height: number;
}

export interface SimulatorViewport {
  device: SimulatorDevice;
  orientation: SimulatorOrientation;
  width: number;
  height: number;
}

// ========================================
// SIMULATOR MESSAGE PROTOCOL
// ========================================

export type SimulatorMessageType =
  | "SIMULATOR_READY"
  | "SIMULATOR_GAME_UPDATE"
  | "SIMULATOR_GAME_RECEIVED"
  | "SIMULATOR_ERROR";

export interface SimulatorReadyMessage {
  type: "SIMULATOR_READY";
  gameId: string;
}

export interface SimulatorGameUpdateMessage {
  type: "SIMULATOR_GAME_UPDATE";
  gameId: string;
  game: Game;
}

export interface SimulatorGameReceivedMessage {
  type: "SIMULATOR_GAME_RECEIVED";
  gameId: string;
}

export interface SimulatorErrorMessage {
  type: "SIMULATOR_ERROR";
  gameId: string;
  message: string;
}

export type SimulatorMessage =
  | SimulatorReadyMessage
  | SimulatorGameUpdateMessage
  | SimulatorGameReceivedMessage
  | SimulatorErrorMessage;
