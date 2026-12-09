import type { GameGraph } from "./types";

interface DFSFrame {
  nodeId: string;
  nextNeighborIndex: number;
}

// ==========================================
// FIRST DFS: FINISHING ORDER
// ==========================================

function getFinishingOrder(graph: GameGraph): string[] {
  const visited = new Set<string>();
  const finishingOrder: string[] = [];

  for (const startId of graph.nodes.keys()) {
    if (visited.has(startId)) {
      continue;
    }

    const stack: DFSFrame[] = [
      {
        nodeId: startId,
        nextNeighborIndex: 0,
      },
    ];

    visited.add(startId);

    while (stack.length > 0) {
      const frame = stack[stack.length - 1];

      const neighbors = graph.adjacencyList.get(frame.nodeId) ?? [];

      if (frame.nextNeighborIndex < neighbors.length) {
        const neighborId = neighbors[frame.nextNeighborIndex];

        frame.nextNeighborIndex++;

        if (!visited.has(neighborId)) {
          visited.add(neighborId);

          stack.push({
            nodeId: neighborId,
            nextNeighborIndex: 0,
          });
        }
      } else {
        finishingOrder.push(frame.nodeId);
        stack.pop();
      }
    }
  }

  return finishingOrder;
}

// ==========================================
// SECOND DFS: REVERSE GRAPH
// ==========================================

export function findStronglyConnectedComponents(graph: GameGraph): string[][] {
  const finishingOrder = getFinishingOrder(graph);

  const visited = new Set<string>();

  const components: string[][] = [];

  for (let i = finishingOrder.length - 1; i >= 0; i--) {
    const startId = finishingOrder[i];

    if (visited.has(startId)) {
      continue;
    }

    const component: string[] = [];
    const stack: string[] = [startId];

    visited.add(startId);

    while (stack.length > 0) {
      const currentId = stack.pop()!;

      component.push(currentId);

      const neighbors = graph.reverseAdjacencyList.get(currentId) ?? [];

      for (const neighborId of neighbors) {
        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          stack.push(neighborId);
        }
      }
    }

    components.push(component);
  }

  return components;
}
