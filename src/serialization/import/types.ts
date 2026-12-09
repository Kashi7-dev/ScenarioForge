import type { Game } from "../../types/game";

import type { ValidationReport } from "../../validation";

import type { GameDocument, SerializationIssue } from "../types";

import type { MediaPortabilityReport } from "../export/types";

// ==========================================
// IMPORT OPTIONS
// ==========================================

export type ImportMode = "draft" | "validated";

export type ImportConflictStrategy = "reject" | "duplicate" | "replace";

export interface ImportOptions {
  mode?: ImportMode;
}

// ==========================================
// IMPORT PREVIEW
// ==========================================

export interface GameImportPreview {
  document: GameDocument;

  filename: string;
  sizeBytes: number;

  mode: ImportMode;

  validationReport: ValidationReport;
  validationComplete: boolean;

  mediaReport: MediaPortabilityReport;

  warnings: string[];
}

// ==========================================
// IMPORT PREPARATION RESULT
// ==========================================

export type GameImportResult =
  | {
      success: true;
      data: GameImportPreview;
    }
  | {
      success: false;
      issues: SerializationIssue[];
    };

// ==========================================
// CONFLICT RESOLUTION
// ==========================================

export interface ImportConflict {
  hasConflict: boolean;
  incomingGameId: string;
  existingGameTitle?: string;
}

export type ImportAction = "created" | "duplicated" | "replaced";

export interface ResolvedGameImport {
  game: Game;
  action: ImportAction;
}

// ==========================================
// COMMIT RESULT
// ==========================================

export interface GameImportCommitResult {
  gameId: string;
  gameTitle: string;
  action: ImportAction;
}
