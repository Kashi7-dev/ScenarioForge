import type { GameGraph } from "./types";

// ==========================================
// GENERIC BREADTH-FIRST SEARCH
// ==========================================

export function breadthFirstSearch(
  adjacencyList: ReadonlyMap<string, readonly string[]>,

  startNodeIds: readonly string[],
): Set<string> {
  const visited = new Set<string>();

  const queue: string[] = [];

  // ========================================
  // INITIALIZE STARTING NODES
  // ========================================

  for (const nodeId of startNodeIds) {
    if (adjacencyList.has(nodeId) && !visited.has(nodeId)) {
      visited.add(nodeId);

      queue.push(nodeId);
    }
  }

  // ========================================
  // BFS TRAVERSAL
  // ========================================

  let head = 0;

  while (head < queue.length) {
    const currentNodeId = queue[head];

    head++;

    const neighbors = adjacencyList.get(currentNodeId) ?? [];

    for (const neighborId of neighbors) {
      if (adjacencyList.has(neighborId) && !visited.has(neighborId)) {
        visited.add(neighborId);

        queue.push(neighborId);
      }
    }
  }

  return visited;
}

// ==========================================
// TRAVERSE FROM START SCENE
// ==========================================

export function traverseFromStart(graph: GameGraph): Set<string> {
  const startNode = graph.nodes.get(graph.startNodeId);

  if (!startNode || startNode.type !== "scene") {
    return new Set<string>();
  }

  return breadthFirstSearch(graph.adjacencyList, [graph.startNodeId]);
}

// ==========================================
// REVERSE TRAVERSAL FROM ENDINGS
// ==========================================

export function traverseFromEndings(graph: GameGraph): Set<string> {
  const endingIds = [...graph.nodes.values()]
    .filter((node) => node.type === "ending")
    .map((node) => node.id);

  return breadthFirstSearch(graph.reverseAdjacencyList, endingIds);
}
