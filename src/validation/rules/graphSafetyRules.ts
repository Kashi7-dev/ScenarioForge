import type { Game } from "../../types/game";

import type { ValidationIssue } from "../types";

import type { ValidationContext } from "../engine/types";

import { VALIDATION_CODES as CODES } from "../constants";

import { isBlank, findDuplicateIds } from "../validationUtils";

import { buildGameGraph } from "../graph/graphBuilder";

import {
  traverseFromStart,
  traverseFromEndings,
} from "../graph/graphTraversal";

import { detectCycles } from "../graph/cycleDetection";

import { analyzeDeadEnds } from "../graph/deadEndAnalysis";

// ==========================================
// GRAPH SAFETY VALIDATION
// ==========================================

export function validateGraphSafetyRules(
  game: Game,
  context?: ValidationContext,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // ========================================
  // VALIDATE PREREQUISITES
  // ========================================

  const nodeIds = [
    ...game.scenes.map((scene) => scene.id),
    ...game.endings.map((ending) => ending.id),
  ];

  const hasInvalidIds = nodeIds.some((id) => isBlank(id));

  const hasDuplicateIds = findDuplicateIds(nodeIds).length > 0;

  const hasValidStartScene =
    !isBlank(game.startSceneId) &&
    game.scenes.some((scene) => scene.id === game.startSceneId);

  if (hasInvalidIds || hasDuplicateIds || !hasValidStartScene) {
    return issues;
  }

  // Missing endings are handled
  // by structural validation.

  if (game.endings.length === 0) {
    return issues;
  }

  // ========================================
  // BUILD GRAPH AND ANALYZE
  // ========================================

  // Reuse the shared context only when
  // it belongs to the current game
  // and contains a valid graph.

  const sharedContext =
    context?.game === game && context.graph ? context : undefined;

  const graph = sharedContext?.graph ?? buildGameGraph(game);

  const reachableNodes =
    sharedContext?.reachableNodes ?? traverseFromStart(graph);

  const nodesCanReachEnding =
    sharedContext?.nodesCanReachEnding ?? traverseFromEndings(graph);

  const cycleResult =
    sharedContext?.cycleAnalysis ??
    detectCycles(graph, reachableNodes, nodesCanReachEnding);

  const deadEndResult =
    sharedContext?.deadEndAnalysis ??
    analyzeDeadEnds(graph, reachableNodes, nodesCanReachEnding);

  const reportedNodes = new Set<string>();

  // ========================================
  // CYCLES WITH EXIT
  // ========================================

  for (const cycle of cycleResult.escapableCycles) {
    const titles = cycle.nodeIds.map((id) => graph.nodes.get(id)?.title ?? id);

    issues.push({
      gameId: game.id,

      sceneId: cycle.nodeIds[0],

      category: "graph",

      severity: "warning",

      code: CODES.CYCLE_WITH_EXIT,

      message: `A cycle was detected among: ${titles.join(", ")}.`,

      suggestion:
        "Ensure this loop is intentional and players can choose a path to an ending.",
    });
  }

  // ========================================
  // CYCLES WITHOUT EXIT
  // ========================================

  for (const cycle of cycleResult.trappedCycles) {
    const titles = cycle.nodeIds.map((id) => graph.nodes.get(id)?.title ?? id);

    issues.push({
      gameId: game.id,

      sceneId: cycle.nodeIds[0],

      category: "graph",

      severity: "error",

      code: CODES.CYCLE_WITHOUT_EXIT,

      message: `A trapped cycle was detected among: ${titles.join(", ")}.`,

      suggestion:
        "Add a choice that leads from this cycle to a scene or ending with a valid completion path.",
    });

    for (const nodeId of cycle.nodeIds) {
      reportedNodes.add(nodeId);
    }
  }

  // ========================================
  // DEAD-END SCENES
  // ========================================

  for (const sceneId of deadEndResult.reachableDeadEndSceneIds) {
    const title = graph.nodes.get(sceneId)?.title ?? sceneId;

    issues.push({
      gameId: game.id,

      sceneId,

      category: "graph",

      severity: "error",

      code: CODES.DEAD_END_SCENE,

      message: `Scene "${title}" has no valid outgoing choices.`,

      suggestion: "Add a choice leading to an existing scene or ending.",
    });

    reportedNodes.add(sceneId);
  }

  // ========================================
  // OTHER TRAPPED SCENES
  // ========================================

  for (const sceneId of deadEndResult.reachableTrappedSceneIds) {
    // Avoid duplicate graph safety issues.

    if (reportedNodes.has(sceneId)) {
      continue;
    }

    const title = graph.nodes.get(sceneId)?.title ?? sceneId;

    issues.push({
      gameId: game.id,

      sceneId,

      category: "graph",

      severity: "error",

      code: CODES.TRAPPED_SCENE,

      message: `Scene "${title}" cannot lead to any ending.`,

      suggestion:
        "Create a valid completion path from this scene to an ending.",
    });
  }

  // ========================================
  // RETURN VALIDATION ISSUES
  // ========================================

  return issues;
}
