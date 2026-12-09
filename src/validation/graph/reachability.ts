import type { GameGraph, ReachabilityResult } from "./types";

import { traverseFromStart } from "./graphTraversal";

// ==========================================
// ANALYZE GAME REACHABILITY
// ==========================================

export function analyzeReachability(graph: GameGraph): ReachabilityResult {
  const startNode = graph.nodes.get(graph.startNodeId);

  const hasValidStartNode = startNode?.type === "scene";

  // ========================================
  // RUN BFS
  // ========================================

  const reachableNodeIds = traverseFromStart(graph);

  const unreachableNodeIds = new Set<string>();

  const reachableSceneIds: string[] = [];

  const unreachableSceneIds: string[] = [];

  const reachableEndingIds: string[] = [];

  const unreachableEndingIds: string[] = [];

  // ========================================
  // CLASSIFY NODES
  // ========================================

  for (const node of graph.nodes.values()) {
    const isReachable = reachableNodeIds.has(node.id);

    if (!isReachable) {
      unreachableNodeIds.add(node.id);
    }

    if (node.type === "scene") {
      if (isReachable) {
        reachableSceneIds.push(node.id);
      } else {
        unreachableSceneIds.push(node.id);
      }
    }

    if (node.type === "ending") {
      if (isReachable) {
        reachableEndingIds.push(node.id);
      } else {
        unreachableEndingIds.push(node.id);
      }
    }
  }

  // ========================================
  // CALCULATE METRICS
  // ========================================

  const totalNodes = graph.nodes.size;

  const reachableCount = reachableNodeIds.size;

  const unreachableCount = unreachableNodeIds.size;

  const coveragePercentage =
    totalNodes === 0
      ? 0
      : Math.round((reachableCount / totalNodes) * 10000) / 100;

  // ========================================
  // RETURN ANALYSIS
  // ========================================

  return {
    startNodeId: graph.startNodeId,

    hasValidStartNode,

    reachableNodeIds,

    unreachableNodeIds,

    reachableSceneIds,

    unreachableSceneIds,

    reachableEndingIds,

    unreachableEndingIds,

    totalNodes,

    reachableCount,

    unreachableCount,

    coveragePercentage,

    hasReachableEnding: reachableEndingIds.length > 0,
  };
}
