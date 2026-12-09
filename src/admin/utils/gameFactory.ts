import type { Game } from "../../types/game";

import type { GameFormData } from "../types/admin";

export function generateGameId(): string {
  return `game-${crypto.randomUUID()}`;
}

export function createGame(data: GameFormData): Game {
  return {
    id: generateGameId(),

    title: data.title.trim(),

    description: data.description.trim(),

    startSceneId: "",

    stats: [],

    scenes: [],

    endings: [],
  };
}

export function duplicateGame(game: Game): Game {
  const clonedGame = structuredClone(game);

  return {
    ...clonedGame,

    id: generateGameId(),

    title: `${game.title} (Copy)`,
  };
}
