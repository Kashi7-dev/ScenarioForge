import type { Game } from "../../types/game";

import type { ValidationIssue, ValidationReport } from "../types";

import type { GameGraph } from "../graph/types";

import type { CycleAnalysisResult } from "../graph/cycleDetection";

import type { DeadEndAnalysisResult } from "../graph/deadEndAnalysis";

// ==========================================
// VALIDATION CONTEXT
// ==========================================

export interface ValidationContext {
  readonly game: Game;

  readonly graph: GameGraph | null;

  readonly reachableNodes: ReadonlySet<string>;

  readonly nodesCanReachEnding: ReadonlySet<string>;

  readonly cycleAnalysis: CycleAnalysisResult | null;

  readonly deadEndAnalysis: DeadEndAnalysisResult | null;
}

// ==========================================
// RULE REGISTRY
// ==========================================

export type ValidationPhase = "structural" | "graph" | "media";

export interface RegisteredValidationRule {
  readonly id: string;

  readonly name: string;

  readonly phase: ValidationPhase;

  readonly validate: (context: ValidationContext) => ValidationIssue[];
}

// ==========================================
// ENGINE OPTIONS
// ==========================================

export interface ValidationOptions {
  phases?: readonly ValidationPhase[];
}

// ==========================================
// DIAGNOSTICS
// ==========================================

export interface ValidationDiagnostics {
  graphAnalyzed: boolean;

  totalNodes: number;

  totalScenes: number;

  totalEndings: number;

  totalChoices: number;

  reachableScenes: number;

  reachableEndings: number;

  unreachableScenes: number;

  unreachableEndings: number;

  reachabilityCoverage: number | null;

  cycleGroups: number;

  trappedCycles: number;

  deadEndScenes: number;

  trappedScenes: number;

  scenesCanReachEnding: number;

  executedRules: number;

  executionTimeMs: number;
}

// ==========================================
// RULE EXECUTION RESULT
// ==========================================

export interface RuleExecutionResult {
  ruleId: string;

  ruleName: string;

  phase: ValidationPhase;

  issueCount: number;

  executionTimeMs: number;
}

// ==========================================
// ENGINE RESULT
// ==========================================

export interface ValidationEngineResult {
  report: ValidationReport;

  diagnostics: ValidationDiagnostics;

  ruleResults: RuleExecutionResult[];

  isComplete: boolean;
}
