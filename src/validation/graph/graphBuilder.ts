import type { Game } from "../../types/game";

import type { GameGraph, GraphNode, GraphEdge } from "./types";

// ==========================================
// BUILD GAME GRAPH
// ==========================================

export function buildGameGraph(game: Game): GameGraph {
  const nodes = new Map<string, GraphNode>();

  const edges: GraphEdge[] = [];

  const invalidEdges: GraphEdge[] = [];

  const adjacencyList = new Map<string, string[]>();

  const reverseAdjacencyList = new Map<string, string[]>();

  // ========================================
  // REGISTER SCENE NODES
  // ========================================

  for (const scene of game.scenes) {
    nodes.set(scene.id, {
      id: scene.id,
      title: scene.title,
      type: "scene",
    });
  }

  // ========================================
  // REGISTER ENDING NODES
  // ========================================

  for (const ending of game.endings) {
    nodes.set(ending.id, {
      id: ending.id,
      title: ending.title,
      type: "ending",
    });
  }

  // ========================================
  // INITIALIZE ADJACENCY LISTS
  // ========================================

  for (const nodeId of nodes.keys()) {
    adjacencyList.set(nodeId, []);

    reverseAdjacencyList.set(nodeId, []);
  }

  // ========================================
  // BUILD EDGES FROM CHOICES
  // ========================================

  for (const scene of game.scenes) {
    for (const choice of scene.choices) {
      const edge: GraphEdge = {
        id: JSON.stringify([scene.id, choice.id]),

        source: scene.id,

        target: choice.nextSceneId,

        choiceId: choice.id,

        label: choice.text,
      };

      // Invalid destinations are not added
      // to the traversable graph.

      if (!nodes.has(edge.source) || !nodes.has(edge.target)) {
        invalidEdges.push(edge);

        continue;
      }

      edges.push(edge);

      // Forward connection

      adjacencyList.get(edge.source)?.push(edge.target);

      // Reverse connection

      reverseAdjacencyList.get(edge.target)?.push(edge.source);
    }
  }

  return {
    gameId: game.id,

    startNodeId: game.startSceneId,

    nodes,

    edges,

    adjacencyList,

    reverseAdjacencyList,

    invalidEdges,
  };
}
