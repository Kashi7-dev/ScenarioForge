import type { Game } from "../types/game";

import type { ValidationIssue, ValidationReport } from "./types";

import type { ValidationEngineResult, ValidationOptions } from "./engine/types";

import { validationEngine } from "./engine/ValidationEngine";

// ==========================================
// STRUCTURAL VALIDATION
// ==========================================

export function validateStructure(game: Game): ValidationIssue[] {
  return validationEngine.validate(game, {
    phases: ["structural"],
  }).report.issues;
}

export function validateGameStructure(game: Game): ValidationReport {
  return validationEngine.validate(game, {
    phases: ["structural"],
  }).report;
}

// ==========================================
// GRAPH VALIDATION
// ==========================================

export function validateGraph(game: Game): ValidationIssue[] {
  return validationEngine.validate(game, {
    phases: ["graph"],
  }).report.issues;
}

// ==========================================
// MEDIA VALIDATION
// ==========================================

export function validateMedia(game: Game): ValidationIssue[] {
  return validationEngine.validate(game, {
    phases: ["media"],
  }).report.issues;
}

// ==========================================
// FULL GAME VALIDATION
// ==========================================

export function validateGame(game: Game): ValidationReport {
  return validationEngine.validate(game).report;
}

// ==========================================
// DETAILED VALIDATION
// ==========================================

export function validateGameDetailed(
  game: Game,

  options?: ValidationOptions,
): ValidationEngineResult {
  return validationEngine.validate(game, options);
}

// ==========================================
// CORE EXPORTS
// ==========================================

export * from "./types";

export * from "./constants";

export * from "./validationUtils";

// ==========================================
// GRAPH EXPORTS
// ==========================================

export * from "./graph/types";

export * from "./graph/graphBuilder";

export * from "./graph/graphTraversal";

export * from "./graph/reachability";

export * from "./graph/stronglyConnected";

export * from "./graph/cycleDetection";

export * from "./graph/deadEndAnalysis";

// ==========================================
// RULE EXPORTS
// ==========================================

export { validateGameRules } from "./rules/gameRules";

export { validateSceneRules } from "./rules/sceneRules";

export { validateChoiceRules } from "./rules/choiceRules";

export { validateEndingRules } from "./rules/endingRules";

export { validateStatRules } from "./rules/statRules";

export { validateReachabilityRules } from "./rules/reachabilityRules";

export { validateGraphSafetyRules } from "./rules/graphSafetyRules";

export { validateMediaRules } from "./rules/mediaRules";

// ==========================================
// ENGINE EXPORTS
// ==========================================

export * from "./engine/types";

export * from "./engine/validationContext";

export * from "./engine/ruleRegistry";

export * from "./engine/ValidationEngine";
