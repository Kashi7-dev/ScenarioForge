export type GraphNodeType = "scene" | "ending";

// ==========================================
// GRAPH NODE
// ==========================================

export interface GraphNode {
  id: string;
  title: string;
  type: GraphNodeType;
}

// ==========================================
// GRAPH EDGE
// ==========================================

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  choiceId: string;
  label: string;
}

// ==========================================
// GAME GRAPH
// ==========================================

export interface GameGraph {
  gameId: string;

  startNodeId: string;

  nodes: Map<string, GraphNode>;

  edges: GraphEdge[];

  adjacencyList: Map<string, string[]>;

  reverseAdjacencyList: Map<string, string[]>;

  invalidEdges: GraphEdge[];
}

// ==========================================
// REACHABILITY RESULT
// ==========================================

export interface ReachabilityResult {
  startNodeId: string;

  hasValidStartNode: boolean;

  reachableNodeIds: Set<string>;

  unreachableNodeIds: Set<string>;

  reachableSceneIds: string[];

  unreachableSceneIds: string[];

  reachableEndingIds: string[];

  unreachableEndingIds: string[];

  totalNodes: number;

  reachableCount: number;

  unreachableCount: number;

  coveragePercentage: number;

  hasReachableEnding: boolean;
}
