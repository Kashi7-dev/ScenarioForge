import type { GameGraph } from "./types";

import { findStronglyConnectedComponents } from "./stronglyConnected";

import { traverseFromStart, traverseFromEndings } from "./graphTraversal";

// ==========================================
// CYCLE TYPES
// ==========================================

export interface CycleInfo {
  nodeIds: string[];

  isSelfLoop: boolean;

  isReachable: boolean;

  hasPathToEnding: boolean;
}

export interface CycleAnalysisResult {
  cycles: CycleInfo[];

  reachableCycles: CycleInfo[];

  unreachableCycles: CycleInfo[];

  escapableCycles: CycleInfo[];

  trappedCycles: CycleInfo[];

  totalCycles: number;

  hasCycles: boolean;

  hasTrappedCycles: boolean;
}

// ==========================================
// DETECT CYCLES
// ==========================================

export function detectCycles(
  graph: GameGraph,

  reachableNodes: ReadonlySet<string> = traverseFromStart(graph),

  nodesCanReachEnding: ReadonlySet<string> = traverseFromEndings(graph),
): CycleAnalysisResult {
  const components = findStronglyConnectedComponents(graph);

  const cycles: CycleInfo[] = [];

  for (const component of components) {
    const isSelfLoop =
      component.length === 1 &&
      (graph.adjacencyList.get(component[0]) ?? []).includes(component[0]);

    const containsCycle = component.length > 1 || isSelfLoop;

    if (!containsCycle) {
      continue;
    }

    const isReachable = component.some((nodeId) => reachableNodes.has(nodeId));

    const hasPathToEnding = component.some((nodeId) =>
      nodesCanReachEnding.has(nodeId),
    );

    cycles.push({
      nodeIds: component,

      isSelfLoop,

      isReachable,

      hasPathToEnding,
    });
  }

  const reachableCycles = cycles.filter((cycle) => cycle.isReachable);

  const unreachableCycles = cycles.filter((cycle) => !cycle.isReachable);

  const escapableCycles = reachableCycles.filter(
    (cycle) => cycle.hasPathToEnding,
  );

  const trappedCycles = reachableCycles.filter(
    (cycle) => !cycle.hasPathToEnding,
  );

  return {
    cycles,

    reachableCycles,

    unreachableCycles,

    escapableCycles,

    trappedCycles,

    totalCycles: cycles.length,

    hasCycles: cycles.length > 0,

    hasTrappedCycles: trappedCycles.length > 0,
  };
}
