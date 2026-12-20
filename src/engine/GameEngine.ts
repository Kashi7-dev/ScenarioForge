import type { Game, GameScene, GameEnding, GameStats } from "../types/game";

import { isChoiceAvailable } from "../utils/choiceConditions";

// ==========================================
// GAME STATE
// ==========================================

export interface GameState {
  currentNodeId: string;
  stats: GameStats;
  history: string[];
  isFinished: boolean;
}

// ==========================================
// GAME ENGINE
// ==========================================

export class GameEngine {
  private game: Game;

  private state: GameState;

  constructor(game: Game) {
    this.game = game;

    this.state = this.createInitialState();
  }

  // ==========================================
  // INITIAL STATE
  // ==========================================

  private createInitialState(): GameState {
    const initialStats: GameStats = {};

    const statIds = new Set<string>();

    for (const stat of this.game.stats) {
      if (statIds.has(stat.id)) {
        throw new Error(`Duplicate stat ID: ${stat.id}`);
      }

      statIds.add(stat.id);

      if (
        !Number.isFinite(stat.initialValue) ||
        !Number.isFinite(stat.min) ||
        !Number.isFinite(stat.max) ||
        stat.min > stat.max ||
        stat.initialValue < stat.min ||
        stat.initialValue > stat.max
      ) {
        throw new Error(`Invalid stat definition: ${stat.id}`);
      }

      initialStats[stat.id] = stat.initialValue;
    }

    const startSceneExists = this.game.scenes.some(
      (scene) => scene.id === this.game.startSceneId,
    );

    if (!startSceneExists) {
      throw new Error("Starting scene not found.");
    }

    return {
      currentNodeId: this.game.startSceneId,

      stats: initialStats,

      history: [],

      isFinished: false,
    };
  }

  // ==========================================
  // GET STATE
  // ==========================================

  getState(): GameState {
    return {
      ...this.state,

      stats: { ...this.state.stats },

      history: [...this.state.history],
    };
  }

  // ==========================================
  // GET CURRENT SCENE
  // ==========================================

  getCurrentScene(): GameScene | undefined {
    return this.game.scenes.find(
      (scene) => scene.id === this.state.currentNodeId,
    );
  }

  // ==========================================
  // GET CURRENT ENDING
  // ==========================================

  getCurrentEnding(): GameEnding | undefined {
    return this.game.endings.find(
      (ending) => ending.id === this.state.currentNodeId,
    );
  }

  // ==========================================
  // GET AVAILABLE CHOICES
  // ==========================================

  getAvailableChoices() {
    const scene = this.getCurrentScene();

    if (!scene || this.state.isFinished) {
      return [];
    }

    return scene.choices.filter((choice) =>
      isChoiceAvailable(choice, this.state.stats),
    );
  }

  // ==========================================
  // CHOOSE
  // ==========================================

  choose(choiceId: string): void {
    if (this.state.isFinished) {
      throw new Error("Game has already finished.");
    }

    const scene = this.getCurrentScene();

    if (!scene) {
      throw new Error("Current scene not found.");
    }

    const choice = scene.choices.find((item) => item.id === choiceId);

    if (!choice) {
      throw new Error("Invalid choice.");
    }

    // Validate conditions again inside the engine.
    if (!isChoiceAvailable(choice, this.state.stats)) {
      throw new Error("Choice conditions are not satisfied.");
    }

    // ========================================
    // VALIDATE DESTINATION
    // ========================================

    const nextScene = this.game.scenes.find(
      (item) => item.id === choice.nextSceneId,
    );

    const nextEnding = this.game.endings.find(
      (item) => item.id === choice.nextSceneId,
    );

    if (!nextScene && !nextEnding) {
      throw new Error("Next node not found.");
    }

    // ========================================
    // CALCULATE STATS
    // ========================================

    const nextStats: GameStats = {
      ...this.state.stats,
    };

    for (const [statId, effect] of Object.entries(choice.effects ?? {})) {
      const definition = this.game.stats.find((stat) => stat.id === statId);

      if (!definition) {
        throw new Error(`Unknown stat: ${statId}`);
      }

      if (!Number.isFinite(effect)) {
        throw new Error(`Invalid effect value: ${statId}`);
      }

      const currentValue = nextStats[statId];

      if (!Number.isFinite(currentValue)) {
        throw new Error(`Invalid current stat value: ${statId}`);
      }

      const updatedValue = currentValue + effect;

      if (!Number.isFinite(updatedValue)) {
        throw new Error(`Stat calculation failed: ${statId}`);
      }

      nextStats[statId] = Math.max(
        definition.min,
        Math.min(definition.max, updatedValue),
      );
    }

    // ========================================
    // COMMIT STATE
    // ========================================

    this.state = {
      currentNodeId: choice.nextSceneId,

      stats: nextStats,

      history: [...this.state.history, choiceId],

      isFinished: Boolean(nextEnding),
    };
  }

  // ==========================================
  // RESTART
  // ==========================================

  restart(): void {
    this.state = this.createInitialState();
  }
}
