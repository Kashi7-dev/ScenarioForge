import type { Game } from "../../types/game";

import type { ValidationIssue, ValidationReport } from "../types";

import type {
  ValidationContext,
  ValidationDiagnostics,
  ValidationEngineResult,
  ValidationOptions,
  ValidationPhase,
  RuleExecutionResult,
} from "./types";

import {
  createValidationSummary,
  sortValidationIssues,
  hasValidationErrors,
} from "../validationUtils";

import { createValidationContext } from "./validationContext";

import {
  DEFAULT_VALIDATION_RULES,
  ValidationRuleRegistry,
} from "./ruleRegistry";

// ==========================================
// VALIDATION PHASES
// ==========================================

const ALL_PHASES: readonly ValidationPhase[] = ["structural", "graph", "media"];

// ==========================================
// CREATE REPORT
// ==========================================

function createReport(
  game: Game,

  issues: ValidationIssue[],

  isComplete: boolean,
): ValidationReport {
  const sortedIssues = sortValidationIssues(issues);

  const summary = createValidationSummary(sortedIssues);

  const hasErrors = hasValidationErrors(sortedIssues);

  return {
    gameId: game.id,

    isValid: !hasErrors,

    canPublish: isComplete && !hasErrors,

    issues: sortedIssues,

    summary,

    validatedAt: new Date().toISOString(),
  };
}

// ==========================================
// CREATE DIAGNOSTICS
// ==========================================

function createDiagnostics(
  context: ValidationContext,

  executedRules: number,

  executionTimeMs: number,
): ValidationDiagnostics {
  const {
    game,

    graph,

    reachableNodes,

    nodesCanReachEnding,

    cycleAnalysis,

    deadEndAnalysis,
  } = context;

  const graphAnalyzed = graph !== null;

  const totalScenes = game.scenes.length;

  const totalEndings = game.endings.length;

  const totalNodes = totalScenes + totalEndings;

  const totalChoices = game.scenes.reduce(
    (sum, scene) => sum + scene.choices.length,
    0,
  );

  const reachableScenes = game.scenes.filter((scene) =>
    reachableNodes.has(scene.id),
  ).length;

  const reachableEndings = game.endings.filter((ending) =>
    reachableNodes.has(ending.id),
  ).length;

  const reachableCount = reachableScenes + reachableEndings;

  const reachabilityCoverage =
    graphAnalyzed && totalNodes > 0
      ? Math.round((reachableCount / totalNodes) * 10000) / 100
      : null;

  return {
    graphAnalyzed,

    totalNodes,

    totalScenes,

    totalEndings,

    totalChoices,

    reachableScenes,

    reachableEndings,

    unreachableScenes: graphAnalyzed ? totalScenes - reachableScenes : 0,

    unreachableEndings: graphAnalyzed ? totalEndings - reachableEndings : 0,

    reachabilityCoverage,

    cycleGroups: cycleAnalysis?.totalCycles ?? 0,

    trappedCycles: cycleAnalysis?.trappedCycles.length ?? 0,

    deadEndScenes: deadEndAnalysis?.reachableDeadEndSceneIds.length ?? 0,

    trappedScenes: deadEndAnalysis?.reachableTrappedSceneIds.length ?? 0,

    scenesCanReachEnding: game.scenes.filter((scene) =>
      nodesCanReachEnding.has(scene.id),
    ).length,

    executedRules,

    executionTimeMs,
  };
}

// ==========================================
// VALIDATION ENGINE
// ==========================================

export class ValidationEngine {
  private readonly registry: ValidationRuleRegistry;

  constructor(registry = new ValidationRuleRegistry()) {
    this.registry = registry;
  }

  validate(
    game: Game,

    options: ValidationOptions = {},
  ): ValidationEngineResult {
    const startTime = performance.now();

    const selectedPhases = new Set(options.phases ?? ALL_PHASES);

    const rules = this.registry.getRules();

    const context = createValidationContext(
      game,

      selectedPhases.has("graph"),
    );

    const issues: ValidationIssue[] = [];

    const ruleResults: RuleExecutionResult[] = [];

    const executedRuleIds = new Set<string>();

    // Execute rules in phase order.

    for (const phase of ALL_PHASES) {
      if (!selectedPhases.has(phase)) {
        continue;
      }

      // Graph analysis is unavailable
      // when prerequisites are invalid.

      if (phase === "graph" && !context.graph) {
        continue;
      }

      const phaseRules = rules.filter((rule) => rule.phase === phase);

      for (const rule of phaseRules) {
        const ruleStart = performance.now();

        const ruleIssues = rule.validate(context);

        issues.push(...ruleIssues);

        executedRuleIds.add(rule.id);

        ruleResults.push({
          ruleId: rule.id,

          ruleName: rule.name,

          phase: rule.phase,

          issueCount: ruleIssues.length,

          executionTimeMs: performance.now() - ruleStart,
        });
      }
    }

    // ======================================
    // CHECK VALIDATION COMPLETENESS
    // ======================================

    const allPhasesSelected = ALL_PHASES.every((phase) =>
      selectedPhases.has(phase),
    );

    const allDefaultRulesExecuted = DEFAULT_VALIDATION_RULES.every(
      (defaultRule) =>
        rules.includes(defaultRule) && executedRuleIds.has(defaultRule.id),
    );

    const isComplete =
      allPhasesSelected && allDefaultRulesExecuted && context.graph !== null;

    const report = createReport(
      game,

      issues,

      isComplete,
    );

    const diagnostics = createDiagnostics(
      context,

      ruleResults.length,

      0,
    );

    diagnostics.executionTimeMs = performance.now() - startTime;

    return {
      report,

      diagnostics,

      ruleResults,

      isComplete,
    };
  }

  getRegistry(): ValidationRuleRegistry {
    return this.registry;
  }
}

// ==========================================
// DEFAULT ENGINE INSTANCE
// ==========================================

export const validationEngine = new ValidationEngine();
