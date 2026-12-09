import type { GameGraph } from "./types";

import { traverseFromStart, traverseFromEndings } from "./graphTraversal";

// ==========================================
// DEAD-END ANALYSIS RESULT
// ==========================================

export interface DeadEndAnalysisResult {
  nodesCanReachEnding: Set<string>;

  deadEndSceneIds: string[];

  trappedSceneIds: string[];

  reachableDeadEndSceneIds: string[];

  reachableTrappedSceneIds: string[];

  safeSceneIds: string[];

  trapEntrySceneIds: string[];

  hasDeadEnds: boolean;

  hasTrappedScenes: boolean;
}

// ==========================================
// ANALYZE DEAD ENDS
// ==========================================

export function analyzeDeadEnds(
  graph: GameGraph,

  reachableNodes: ReadonlySet<string> = traverseFromStart(graph),

  nodesCanReachEnding: ReadonlySet<string> = traverseFromEndings(graph),
): DeadEndAnalysisResult {
  const deadEndSceneIds: string[] = [];

  const trappedSceneIds: string[] = [];

  const reachableDeadEndSceneIds: string[] = [];

  const reachableTrappedSceneIds: string[] = [];

  const safeSceneIds: string[] = [];

  const trapEntrySceneIds: string[] = [];

  for (const node of graph.nodes.values()) {
    if (node.type !== "scene") {
      continue;
    }

    const neighbors = graph.adjacencyList.get(node.id) ?? [];

    const isReachable = reachableNodes.has(node.id);

    const isDeadEnd = neighbors.length === 0;

    const canReachEnding = nodesCanReachEnding.has(node.id);

    // ======================================
    // DEAD-END SCENES
    // ======================================

    if (isDeadEnd) {
      deadEndSceneIds.push(node.id);

      if (isReachable) {
        reachableDeadEndSceneIds.push(node.id);
      }
    }

    // ======================================
    // TRAPPED SCENES
    // ======================================

    if (!canReachEnding) {
      trappedSceneIds.push(node.id);

      if (isReachable) {
        reachableTrappedSceneIds.push(node.id);
      }
    } else {
      safeSceneIds.push(node.id);
    }

    // ======================================
    // TRAP ENTRY SCENES
    // ======================================

    if (isReachable && !canReachEnding) {
      const incomingNodes = graph.reverseAdjacencyList.get(node.id) ?? [];

      const isTrapEntry =
        node.id === graph.startNodeId ||
        incomingNodes.some(
          (sourceId) =>
            reachableNodes.has(sourceId) && nodesCanReachEnding.has(sourceId),
        );

      if (isTrapEntry) {
        trapEntrySceneIds.push(node.id);
      }
    }
  }

  return {
    nodesCanReachEnding: new Set(nodesCanReachEnding),

    deadEndSceneIds,

    trappedSceneIds,

    reachableDeadEndSceneIds,

    reachableTrappedSceneIds,

    safeSceneIds,

    trapEntrySceneIds,

    hasDeadEnds: reachableDeadEndSceneIds.length > 0,

    hasTrappedScenes: reachableTrappedSceneIds.length > 0,
  };
}
