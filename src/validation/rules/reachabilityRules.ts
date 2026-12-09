import type { Game } from "../../types/game";

import type { ValidationIssue } from "../types";

import { VALIDATION_CODES as CODES } from "../constants";

import { isBlank, findDuplicateIds } from "../validationUtils";

import { buildGameGraph } from "../graph/graphBuilder";

import { analyzeReachability } from "../graph/reachability";
import type { ValidationContext } from "../engine/types";

// ==========================================
// VALIDATE GAME REACHABILITY
// ==========================================

export function validateReachabilityRules(
  game: Game,

  context?: ValidationContext,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // ========================================
  // CHECK GRAPH PREREQUISITES
  // ========================================

  const nodeIds = [
    ...game.scenes.map((scene) => scene.id),

    ...game.endings.map((ending) => ending.id),
  ];

  const hasInvalidNodeIds = nodeIds.some((id) => isBlank(id));

  const hasDuplicateNodeIds = findDuplicateIds(nodeIds).length > 0;

  const hasValidStartScene =
    !isBlank(game.startSceneId) &&
    game.scenes.some((scene) => scene.id === game.startSceneId);

  // Structural rules already report these
  // errors. Avoid misleading graph results.

  if (hasInvalidNodeIds || hasDuplicateNodeIds || !hasValidStartScene) {
    return issues;
  }

  // ========================================
  // BUILD AND ANALYZE GRAPH
  // ========================================

  const graph = context?.graph ?? buildGameGraph(game);

  const result = analyzeReachability(graph);

  // ========================================
  // UNREACHABLE SCENES
  // ========================================

  for (const sceneId of result.unreachableSceneIds) {
    const node = graph.nodes.get(sceneId);

    issues.push({
      gameId: game.id,

      sceneId,

      category: "graph",

      severity: "warning",

      code: CODES.UNREACHABLE_SCENE,

      message: `Scene "${node?.title ?? sceneId}" cannot be reached from the start scene.`,

      suggestion:
        "Connect this scene to a reachable scene or remove it if unused.",
    });
  }

  // ========================================
  // UNREACHABLE ENDINGS
  // ========================================

  for (const endingId of result.unreachableEndingIds) {
    const node = graph.nodes.get(endingId);

    issues.push({
      gameId: game.id,

      endingId,

      category: "graph",

      severity: "warning",

      code: CODES.UNREACHABLE_ENDING,

      message: `Ending "${node?.title ?? endingId}" cannot be reached from the start scene.`,

      suggestion: "Create a valid path from a reachable scene to this ending.",
    });
  }

  // ========================================
  // NO REACHABLE ENDING
  // ========================================

  if (game.endings.length > 0 && !result.hasReachableEnding) {
    issues.push({
      gameId: game.id,

      category: "graph",

      severity: "error",

      code: CODES.NO_REACHABLE_ENDING,

      message: "No ending can be reached from the start scene.",

      suggestion:
        "Create at least one valid path from the start scene to an ending.",
    });
  }

  return issues;
}
