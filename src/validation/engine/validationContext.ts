import type { Game } from "../../types/game";

import type { ValidationContext } from "./types";

import { isBlank, findDuplicateIds } from "../validationUtils";

import { buildGameGraph } from "../graph/graphBuilder";

import {
  traverseFromStart,
  traverseFromEndings,
} from "../graph/graphTraversal";

import { detectCycles } from "../graph/cycleDetection";

import { analyzeDeadEnds } from "../graph/deadEndAnalysis";

// ==========================================
// GRAPH PREREQUISITES
// ==========================================

function canAnalyzeGraph(game: Game): boolean {
  const nodeIds = [
    ...game.scenes.map((scene) => scene.id),

    ...game.endings.map((ending) => ending.id),
  ];

  if (nodeIds.some((id) => isBlank(id))) {
    return false;
  }

  if (findDuplicateIds(nodeIds).length > 0) {
    return false;
  }

  if (isBlank(game.startSceneId)) {
    return false;
  }

  return game.scenes.some((scene) => scene.id === game.startSceneId);
}

// ==========================================
// CREATE VALIDATION CONTEXT
// ==========================================

export function createValidationContext(
  game: Game,
  includeGraph = true,
): ValidationContext {
  if (!includeGraph || !canAnalyzeGraph(game)) {
    return {
      game,

      graph: null,

      reachableNodes: new Set<string>(),

      nodesCanReachEnding: new Set<string>(),

      cycleAnalysis: null,

      deadEndAnalysis: null,
    };
  }

  // Build graph only once.

  const graph = buildGameGraph(game);

  // Forward traversal.

  const reachableNodes = traverseFromStart(graph);

  // Reverse traversal.

  const nodesCanReachEnding = traverseFromEndings(graph);

  // Cycle analysis.

  const cycleAnalysis = detectCycles(
    graph,
    reachableNodes,
    nodesCanReachEnding,
  );

  // Dead-end analysis.

  const deadEndAnalysis = analyzeDeadEnds(
    graph,
    reachableNodes,
    nodesCanReachEnding,
  );

  return {
    game,

    graph,

    reachableNodes,

    nodesCanReachEnding,

    cycleAnalysis,

    deadEndAnalysis,
  };
}
