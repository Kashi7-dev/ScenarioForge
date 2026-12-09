import type { GameStats } from "../../../types/game";

export interface RuntimeStateInput {
  readonly currentNodeId: string;

  readonly stats: Readonly<GameStats>;

  readonly history: readonly unknown[];

  readonly isFinished: boolean;
}

export interface RuntimeDebugSnapshot {
  currentNodeId: string;

  stats: GameStats;

  history: unknown[];

  isFinished: boolean;

  capturedAt: string;
}

export type DebugEventType =
  | "init"
  | "node"
  | "choice"
  | "stat"
  | "finish"
  | "state";

export interface DebugEvent {
  id: string;

  type: DebugEventType;

  message: string;

  timestamp: string;
}

export interface RuntimeDebugData {
  attemptKey: string;

  snapshot: RuntimeDebugSnapshot;

  events: DebugEvent[];
}
