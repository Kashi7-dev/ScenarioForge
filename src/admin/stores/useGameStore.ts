import { create } from "zustand";

import type {
  Game,
  GameScene,
  GameChoice,
  GameEnding,
  StatDefinition,
  ChoiceCondition,
  ChoiceConditionOperator,
  GameDisplayMode,
} from "../../types/game";

import type {
  GameFormData,
  SceneFormData,
  ChoiceFormData,
  ChoiceMoveDirection,
  EndingFormData,
  StatFormData,
} from "../types/admin";

import { demoGame } from "../../data/demoGame";

import {
  createGame as createGameData,
  duplicateGame as duplicateGameData,
} from "../utils/gameFactory";

import {
  createScene as createSceneData,
  duplicateScene as duplicateSceneData,
} from "../utils/sceneFactory";

import { createNewEnding, cloneEnding } from "../utils/endingFactory";

// ==========================================
// 1. GAME STORE INTERFACE
// ==========================================

interface GameStore {
  games: Game[];

  // GAME ACTIONS

  createGame: (data: GameFormData) => string;

  updateGame: (gameId: string, data: GameFormData) => void;
  deleteGame: (gameId: string) => void;

  duplicateGame: (gameId: string) => string | undefined;

  getGameById: (gameId: string) => Game | undefined;

  // SCENE ACTIONS

  createScene: (gameId: string) => string | undefined;

  updateScene: (gameId: string, sceneId: string, data: SceneFormData) => void;

  deleteScene: (gameId: string, sceneId: string) => void;

  duplicateScene: (gameId: string, sceneId: string) => string | undefined;

  setStartScene: (gameId: string, sceneId: string) => void;
  setGameDisplayMode: (gameId: string, displayMode: GameDisplayMode) => void;
  // CHOICE ACTIONS

  createChoice: (
    gameId: string,
    sceneId: string,
    data: ChoiceFormData,
  ) => string;

  updateChoice: (
    gameId: string,
    sceneId: string,
    choiceId: string,
    data: ChoiceFormData,
  ) => void;

  deleteChoice: (gameId: string, sceneId: string, choiceId: string) => void;

  duplicateChoice: (
    gameId: string,
    sceneId: string,
    choiceId: string,
  ) => string;

  moveChoice: (
    gameId: string,
    sceneId: string,
    choiceId: string,
    direction: ChoiceMoveDirection,
  ) => void;
  // ENDING ACTIONS

  createEnding: (gameId: string, data: EndingFormData) => string;

  updateEnding: (
    gameId: string,
    endingId: string,
    data: EndingFormData,
  ) => void;

  deleteEnding: (gameId: string, endingId: string) => void;

  duplicateEnding: (gameId: string, endingId: string) => string;

  // STAT ACTIONS

  createStat: (gameId: string, data: StatFormData) => string;

  updateStat: (gameId: string, statId: string, data: StatFormData) => void;

  deleteStat: (gameId: string, statId: string) => void;

  duplicateStat: (gameId: string, statId: string) => string;
}

// ==========================================
// 2. COMMON HELPER FUNCTIONS
// ==========================================

function requireGame(games: Game[], gameId: string): Game {
  const game = games.find((item) => item.id === gameId);

  if (!game) {
    throw new Error("Game not found.");
  }

  return game;
}

function requireScene(game: Game, sceneId: string): GameScene {
  const scene = game.scenes.find((item) => item.id === sceneId);

  if (!scene) {
    throw new Error("Scene not found.");
  }

  return scene;
}

function requireChoice(scene: GameScene, choiceId: string): GameChoice {
  const choice = scene.choices.find((item) => item.id === choiceId);

  if (!choice) {
    throw new Error("Choice not found.");
  }

  return choice;
}

function requireEnding(game: Game, endingId: string): GameEnding {
  const ending = game.endings.find((item) => item.id === endingId);

  if (!ending) {
    throw new Error("Ending not found.");
  }

  return ending;
}

function requireStat(game: Game, statId: string): StatDefinition {
  const stat = game.stats.find((item) => item.id === statId);

  if (!stat) {
    throw new Error("Stat not found.");
  }

  return stat;
}

// ==========================================
// 3. CHOICE VALIDATION
// ==========================================

function validateChoiceData(game: Game, data: ChoiceFormData): ChoiceFormData {
  const text = data.text.trim();

  if (!text) {
    throw new Error("Choice text is required.");
  }

  if (text.length > 500) {
    throw new Error("Choice text must not exceed 500 characters.");
  }

  const destinationExists =
    game.scenes.some((scene) => scene.id === data.nextSceneId) ||
    game.endings.some((ending) => ending.id === data.nextSceneId);

  if (!destinationExists) {
    throw new Error("The destination node does not exist.");
  }

  // Validate stat effects
  const effects: Record<string, number> = {};

  for (const [statId, value] of Object.entries(data.effects)) {
    const statExists = game.stats.some((stat) => stat.id === statId);

    if (!statExists) {
      throw new Error(`Unknown stat: ${statId}`);
    }

    if (!Number.isFinite(value)) {
      throw new Error(`Invalid effect value for ${statId}.`);
    }

    if (value !== 0) {
      effects[statId] = value;
    }
  }

  // Validate conditional requirements
  const validOperators: ChoiceConditionOperator[] = [
    ">=",
    "<=",
    ">",
    "<",
    "==",
    "!=",
  ];

  const conditions: ChoiceCondition[] = (data.conditions ?? []).map(
    (condition) => {
      const statExists = game.stats.some(
        (stat) => stat.id === condition.statId,
      );

      if (!statExists) {
        throw new Error(`Unknown condition stat: ${condition.statId}`);
      }

      if (!validOperators.includes(condition.operator)) {
        throw new Error(`Invalid condition operator for ${condition.statId}.`);
      }

      if (!Number.isFinite(condition.value)) {
        throw new Error(`Invalid condition value for ${condition.statId}.`);
      }

      return {
        statId: condition.statId,
        operator: condition.operator,
        value: condition.value,
      };
    },
  );

  return {
    text,
    nextSceneId: data.nextSceneId,
    effects,
    conditions,
  };
}

function replaceSceneChoices(
  games: Game[],
  gameId: string,
  sceneId: string,
  choices: GameChoice[],
): Game[] {
  return games.map((game) =>
    game.id === gameId
      ? {
          ...game,
          scenes: game.scenes.map((scene) =>
            scene.id === sceneId ? { ...scene, choices } : scene,
          ),
        }
      : game,
  );
}

// ==========================================
// 4. ENDING VALIDATION
// ==========================================

function validateEndingData(data: EndingFormData): EndingFormData {
  const title = data.title.trim();
  const description = data.description.trim();
  const lesson = data.lesson.trim();

  const validRanks = ["S", "A", "B", "C", "D"];

  if (!title) {
    throw new Error("Ending title is required.");
  }

  if (title.length > 100) {
    throw new Error("Ending title must not exceed 100 characters.");
  }

  if (!description) {
    throw new Error("Ending description is required.");
  }

  if (description.length > 2000) {
    throw new Error("Description must not exceed 2000 characters.");
  }

  if (!lesson) {
    throw new Error("Lesson is required.");
  }

  if (lesson.length > 1000) {
    throw new Error("Lesson must not exceed 1000 characters.");
  }

  if (!validRanks.includes(data.rank)) {
    throw new Error("Invalid ending rank.");
  }

  return {
    title,
    description,
    rank: data.rank,
    lesson,
  };
}

// ==========================================
// 5. STAT VALIDATION
// ==========================================

function validateStatData(
  game: Game,
  data: StatFormData,
  existingStatId?: string,
): StatFormData {
  const id = data.id.trim();
  const name = data.name.trim();

  if (!/^[a-z][a-z0-9_]{0,49}$/.test(id)) {
    throw new Error(
      "Stat ID must start with a lowercase letter " +
        "and contain only lowercase letters, " +
        "numbers or underscores.",
    );
  }

  const reservedIds = [
    "__proto__",
    "constructor",
    "prototype",
    "tostring",
    "valueof",
    "hasownproperty",
  ];

  if (reservedIds.includes(id)) {
    throw new Error("This stat ID is reserved.");
  }

  if (existingStatId !== undefined && id !== existingStatId) {
    throw new Error("Stat ID cannot be changed.");
  }

  const duplicateId = game.stats.some(
    (stat) => stat.id === id && stat.id !== existingStatId,
  );

  if (duplicateId) {
    throw new Error("A stat with this ID already exists.");
  }

  if (!name) {
    throw new Error("Stat name is required.");
  }

  if (name.length > 100) {
    throw new Error("Stat name must not exceed 100 characters.");
  }

  const { min, max, initialValue } = data;

  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    !Number.isFinite(initialValue)
  ) {
    throw new Error("All stat values must be finite numbers.");
  }

  if (min >= max) {
    throw new Error("Maximum value must be greater than minimum value.");
  }

  if (!Number.isFinite(max - min)) {
    throw new Error("The stat range is too large.");
  }

  if (initialValue < min || initialValue > max) {
    throw new Error("Initial value must be between minimum and maximum.");
  }

  return {
    id,
    name,
    min,
    max,
    initialValue,
  };
}

function generateDuplicateStatId(game: Game, originalId: string): string {
  let index = 1;

  while (true) {
    const suffix = index === 1 ? "_copy" : `_copy_${index}`;

    const candidate = originalId.slice(0, 50 - suffix.length) + suffix;

    const exists = game.stats.some((stat) => stat.id === candidate);

    if (!exists) {
      return candidate;
    }

    index++;
  }
}

// ==========================================
// 6. ZUSTAND GAME STORE
// ==========================================

export const useGameStore = create<GameStore>((set, get) => ({
  // INITIAL STATE

  games: [structuredClone(demoGame)],

  // ======================================
  // 6.1. GAME MANAGEMENT
  // ======================================

  createGame: (data) => {
    if (!data.title.trim()) {
      throw new Error("Game title is required.");
    }

    const newGame = createGameData(data);

    set((state) => ({
      games: [...state.games, newGame],
    }));

    return newGame.id;
  },

  updateGame: (gameId, data) => {
    if (!data.title.trim()) {
      throw new Error("Game title is required.");
    }

    set((state) => ({
      games: state.games.map((game) =>
        game.id === gameId
          ? {
              ...game,
              title: data.title.trim(),
              description: data.description.trim(),
            }
          : game,
      ),
    }));
  },
  setGameDisplayMode: (gameId, displayMode) => {
    set((state) => ({
      games: state.games.map((game) =>
        game.id === gameId
          ? { ...game, displayMode }
          : game
      ),
    }));
  },

  deleteGame: (gameId) => {
    set((state) => ({
      games: state.games.filter((game) => game.id !== gameId),
    }));
  },

  duplicateGame: (gameId) => {
    const originalGame = get().games.find((game) => game.id === gameId);

    if (!originalGame) {
      return undefined;
    }

    const newGame = duplicateGameData(originalGame);

    set((state) => ({
      games: [...state.games, newGame],
    }));

    return newGame.id;
  },

  getGameById: (gameId) => {
    return get().games.find((game) => game.id === gameId);
  },

  // ======================================
  // 6.2. SCENE MANAGEMENT
  // ======================================

  createScene: (gameId) => {
    const game = get().getGameById(gameId);

    if (!game) {
      return undefined;
    }

    const newScene = createSceneData();

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              scenes: [...item.scenes, newScene],
              startSceneId: item.startSceneId || newScene.id,
            }
          : item,
      ),
    }));

    return newScene.id;
  },

  updateScene: (gameId, sceneId, data) => {
    const title = data.title.trim();
    const description = data.description.trim();

    if (!title) {
      throw new Error("Scene title is required.");
    }

    if (title.length > 100) {
      throw new Error("Scene title must not exceed 100 characters.");
    }

    if (description.length > 5000) {
      throw new Error("Description must not exceed 5000 characters.");
    }

    set((state) => ({
      games: state.games.map((game) =>
        game.id === gameId
          ? {
              ...game,
              scenes: game.scenes.map((scene) =>
                scene.id === sceneId
                  ? {
                      ...scene,
                      title,
                      description,
                    }
                  : scene,
              ),
            }
          : game,
      ),
    }));
  },

  deleteScene: (gameId, sceneId) => {
    set((state) => ({
      games: state.games.map((game) => {
        if (game.id !== gameId) {
          return game;
        }

        const remainingScenes = game.scenes
          .filter((scene) => scene.id !== sceneId)
          .map((scene) => ({
            ...scene,
            choices: scene.choices.filter(
              (choice) => choice.nextSceneId !== sceneId,
            ),
          }));

        const newStartSceneId =
          game.startSceneId === sceneId
            ? (remainingScenes[0]?.id ?? "")
            : game.startSceneId;

        return {
          ...game,
          scenes: remainingScenes,
          startSceneId: newStartSceneId,
        };
      }),
    }));
  },

  duplicateScene: (gameId, sceneId) => {
    const game = get().getGameById(gameId);

    const originalScene = game?.scenes.find((scene) => scene.id === sceneId);

    if (!originalScene) {
      return undefined;
    }

    const newScene = duplicateSceneData(originalScene);

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              scenes: [...item.scenes, newScene],
            }
          : item,
      ),
    }));

    return newScene.id;
  },

  setStartScene: (gameId, sceneId) => {
    const game = get().getGameById(gameId);

    const exists = game?.scenes.some((scene) => scene.id === sceneId);

    if (!exists) {
      return;
    }

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              startSceneId: sceneId,
            }
          : item,
      ),
    }));
  },

  // ======================================
  // 6.3. CHOICE MANAGEMENT
  // ======================================

  createChoice: (gameId, sceneId, data) => {
    const game = requireGame(get().games, gameId);

    const scene = requireScene(game, sceneId);

    const validatedData = validateChoiceData(game, data);

    const newChoice: GameChoice = {
      id: `choice-${crypto.randomUUID()}`,
      ...validatedData,
    };

    set((state) => ({
      games: replaceSceneChoices(state.games, gameId, sceneId, [
        ...scene.choices,
        newChoice,
      ]),
    }));

    return newChoice.id;
  },

  updateChoice: (gameId, sceneId, choiceId, data) => {
    const game = requireGame(get().games, gameId);

    const scene = requireScene(game, sceneId);

    requireChoice(scene, choiceId);

    const validatedData = validateChoiceData(game, data);

    const updatedChoices = scene.choices.map((choice) =>
      choice.id === choiceId
        ? {
            ...choice,
            ...validatedData,
          }
        : choice,
    );

    set((state) => ({
      games: replaceSceneChoices(state.games, gameId, sceneId, updatedChoices),
    }));
  },

  deleteChoice: (gameId, sceneId, choiceId) => {
    const game = requireGame(get().games, gameId);

    const scene = requireScene(game, sceneId);

    requireChoice(scene, choiceId);

    const remainingChoices = scene.choices.filter(
      (choice) => choice.id !== choiceId,
    );

    set((state) => ({
      games: replaceSceneChoices(
        state.games,
        gameId,
        sceneId,
        remainingChoices,
      ),
    }));
  },

  duplicateChoice: (gameId, sceneId, choiceId) => {
    const game = requireGame(get().games, gameId);

    const scene = requireScene(game, sceneId);

    const originalChoice = requireChoice(scene, choiceId);

    const clonedData = validateChoiceData(game, {
      text: `${originalChoice.text.slice(0, 493)} (Copy)`,
      nextSceneId: originalChoice.nextSceneId,

      effects: {
        ...originalChoice.effects,
      },

      conditions: (originalChoice.conditions ?? []).map((condition) => ({
        ...condition,
      })),
    });

    const newChoice: GameChoice = {
      id: `choice-${crypto.randomUUID()}`,
      ...clonedData,
    };

    const originalIndex = scene.choices.findIndex(
      (choice) => choice.id === choiceId,
    );

    const updatedChoices = [...scene.choices];

    updatedChoices.splice(originalIndex + 1, 0, newChoice);

    set((state) => ({
      games: replaceSceneChoices(state.games, gameId, sceneId, updatedChoices),
    }));

    return newChoice.id;
  },

  moveChoice: (gameId, sceneId, choiceId, direction) => {
    const game = requireGame(get().games, gameId);

    const scene = requireScene(game, sceneId);

    requireChoice(scene, choiceId);

    const currentIndex = scene.choices.findIndex(
      (choice) => choice.id === choiceId,
    );

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= scene.choices.length) {
      return;
    }

    const updatedChoices = [...scene.choices];

    const currentChoice = updatedChoices[currentIndex];

    const targetChoice = updatedChoices[targetIndex];

    if (!currentChoice || !targetChoice) {
      return;
    }

    updatedChoices[currentIndex] = targetChoice;
    updatedChoices[targetIndex] = currentChoice;

    set((state) => ({
      games: replaceSceneChoices(state.games, gameId, sceneId, updatedChoices),
    }));
  },

  // ======================================
  // 6.4. ENDING MANAGEMENT
  // ======================================

  createEnding: (gameId, data) => {
    requireGame(get().games, gameId);

    const validatedData = validateEndingData(data);

    const newEnding = createNewEnding(validatedData);

    set((state) => ({
      games: state.games.map((game) =>
        game.id === gameId
          ? {
              ...game,
              endings: [...game.endings, newEnding],
            }
          : game,
      ),
    }));

    return newEnding.id;
  },

  updateEnding: (gameId, endingId, data) => {
    const game = requireGame(get().games, gameId);

    requireEnding(game, endingId);

    const validatedData = validateEndingData(data);

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              endings: item.endings.map((ending) =>
                ending.id === endingId
                  ? {
                      ...ending,
                      ...validatedData,
                    }
                  : ending,
              ),
            }
          : item,
      ),
    }));
  },

  deleteEnding: (gameId, endingId) => {
    const game = requireGame(get().games, gameId);

    requireEnding(game, endingId);

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              endings: item.endings.filter((ending) => ending.id !== endingId),
              scenes: item.scenes.map((scene) => ({
                ...scene,
                choices: scene.choices.filter(
                  (choice) => choice.nextSceneId !== endingId,
                ),
              })),
            }
          : item,
      ),
    }));
  },

  duplicateEnding: (gameId, endingId) => {
    const game = requireGame(get().games, gameId);

    const originalEnding = requireEnding(game, endingId);

    const newEnding = cloneEnding(originalEnding);

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              endings: [...item.endings, newEnding],
            }
          : item,
      ),
    }));

    return newEnding.id;
  },

  // ======================================
  // 6.5. STATS MANAGEMENT
  // ======================================

  createStat: (gameId, data) => {
    const game = requireGame(get().games, gameId);

    const validatedData = validateStatData(game, data);

    const newStat: StatDefinition = {
      ...validatedData,
    };

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              stats: [...item.stats, newStat],
            }
          : item,
      ),
    }));

    return newStat.id;
  },

  updateStat: (gameId, statId, data) => {
    const game = requireGame(get().games, gameId);

    requireStat(game, statId);

    const validatedData = validateStatData(game, data, statId);

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              stats: item.stats.map((stat) =>
                stat.id === statId
                  ? {
                      ...stat,
                      ...validatedData,
                    }
                  : stat,
              ),
            }
          : item,
      ),
    }));
  },

  deleteStat: (gameId, statId) => {
    const game = requireGame(get().games, gameId);

    requireStat(game, statId);

    set((state) => ({
      games: state.games.map((item) => {
        if (item.id !== gameId) {
          return item;
        }

        return {
          ...item,

          stats: item.stats.filter((stat) => stat.id !== statId),

          scenes: item.scenes.map((scene) => ({
            ...scene,

            choices: scene.choices.map((choice) => ({
              ...choice,

              effects: Object.fromEntries(
                Object.entries(choice.effects).filter(([id]) => id !== statId),
              ),

              conditions: (choice.conditions ?? []).filter(
                (condition) => condition.statId !== statId,
              ),
            })),
          })),
        };
      }),
    }));
  },

  duplicateStat: (gameId, statId) => {
    const game = requireGame(get().games, gameId);

    const originalStat = requireStat(game, statId);

    const newStatId = generateDuplicateStatId(game, originalStat.id);

    const newStat = validateStatData(game, {
      ...originalStat,
      id: newStatId,
      name: `${originalStat.name.slice(0, 93)} (Copy)`,
    });

    set((state) => ({
      games: state.games.map((item) =>
        item.id === gameId
          ? {
              ...item,
              stats: [...item.stats, newStat],
            }
          : item,
      ),
    }));

    return newStat.id;
  },
}));
