import type { Game, GameScene, GameEnding, GameStats } from "../types/game";

// Trạng thái của một lượt chơi
export interface GameState {
  currentNodeId: string;
  stats: GameStats;
  history: string[];
  isFinished: boolean;
}

export class GameEngine {
  private game: Game;
  private state: GameState;

  constructor(game: Game) {
    this.game = game;
    this.state = this.createInitialState();
  }

  // Tạo trạng thái ban đầu
  private createInitialState(): GameState {
    const initialStats: GameStats = {};

    for (const stat of this.game.stats) {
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

  // Lấy bản sao trạng thái hiện tại
  getState(): GameState {
    return {
      ...this.state,
      stats: { ...this.state.stats },
      history: [...this.state.history],
    };
  }

  // Lấy tình huống hiện tại
  getCurrentScene(): GameScene | undefined {
    return this.game.scenes.find(
      (scene) => scene.id === this.state.currentNodeId,
    );
  }

  // Lấy kết thúc hiện tại
  getCurrentEnding(): GameEnding | undefined {
    return this.game.endings.find(
      (ending) => ending.id === this.state.currentNodeId,
    );
  }

  // Người chơi đưa ra lựa chọn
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

    // Kiểm tra đích đến trước khi thay đổi trạng thái
    const nextScene = this.game.scenes.find(
      (item) => item.id === choice.nextSceneId,
    );

    const nextEnding = this.game.endings.find(
      (item) => item.id === choice.nextSceneId,
    );

    if (!nextScene && !nextEnding) {
      throw new Error("Next node not found.");
    }

    // Tính toán Stats trên bản sao để tránh cập nhật một phần
    const nextStats: GameStats = {
      ...this.state.stats,
    };

    for (const [statId, effect] of Object.entries(choice.effects)) {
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

      if (
        !Number.isFinite(definition.min) ||
        !Number.isFinite(definition.max) ||
        definition.min > definition.max
      ) {
        throw new Error(`Invalid stat range: ${statId}`);
      }

      const updatedValue = Math.max(
        definition.min,
        Math.min(definition.max, currentValue + effect),
      );

      if (!Number.isFinite(updatedValue)) {
        throw new Error(`Stat calculation failed: ${statId}`);
      }

      nextStats[statId] = updatedValue;
    }

    // Chỉ cập nhật trạng thái sau khi tất cả kiểm tra thành công
    this.state = {
      ...this.state,
      stats: nextStats,
      history: [...this.state.history, choiceId],
      currentNodeId: choice.nextSceneId,
      isFinished: Boolean(nextEnding),
    };
  }

  // Khởi động lại trò chơi
  restart(): void {
    this.state = this.createInitialState();
  }
}
