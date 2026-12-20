import type { GameStats, ChoiceCondition } from "../../types/game";

export interface GameFormData {
  title: string;
  description: string;
}

export type GameFormMode = "create" | "edit";

export interface SceneFormData {
  title: string;
  description: string;
}

export type EditorTab = "scenes" | "endings" | "stats" | "media" | "validation";

// =====================================
// CHOICE MANAGEMENT
// =====================================

export interface ChoiceFormData {
  text: string;
  nextSceneId: string;
  effects: GameStats;
  conditions?: ChoiceCondition[];
}

export type ChoiceFormMode = "create" | "edit";

export type ChoiceMoveDirection = "up" | "down";

// =====================================
// ENDING MANAGEMENT
// =====================================

export type EndingRank = "S" | "A" | "B" | "C" | "D";

export interface EndingFormData {
  title: string;
  description: string;
  rank: EndingRank;
  lesson: string;
}

export type EndingFormMode = "create" | "edit";

// =====================================
// STATS MANAGEMENT
// =====================================

export interface StatFormData {
  id: string;
  name: string;
  initialValue: number;
  min: number;
  max: number;
}

export type StatFormMode = "create" | "edit";
