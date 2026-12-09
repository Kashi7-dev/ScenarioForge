import type { Game } from "../types/game";

// ==========================================
// VALIDATION SEVERITY
// ==========================================

export type ValidationSeverity = "error" | "warning" | "info";

// ==========================================
// VALIDATION CATEGORY
// ==========================================

export type ValidationCategory =
  | "game"
  | "scene"
  | "choice"
  | "ending"
  | "stat"
  | "media"
  | "interaction"
  | "graph";

// ==========================================
// VALIDATION ISSUE
// ==========================================

export interface ValidationIssue {
  code: string;

  severity: ValidationSeverity;

  category: ValidationCategory;

  message: string;

  suggestion?: string;

  gameId: string;

  sceneId?: string;

  choiceId?: string;

  endingId?: string;

  statId?: string;
}

// ==========================================
// VALIDATION SUMMARY
// ==========================================

export interface ValidationSummary {
  total: number;

  errors: number;

  warnings: number;

  infos: number;
}

// ==========================================
// VALIDATION REPORT
// ==========================================

export interface ValidationReport {
  gameId: string;

  isValid: boolean;

  canPublish: boolean;

  issues: ValidationIssue[];

  summary: ValidationSummary;

  validatedAt: string;
}

// ==========================================
// VALIDATION RULE
// ==========================================

export type ValidationRule = (game: Game) => ValidationIssue[];
