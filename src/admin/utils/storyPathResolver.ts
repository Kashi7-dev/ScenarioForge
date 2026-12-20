import type {
  Game,
  GameScene,
  GameChoice,
  GameEnding,
  GameStats,
} from "../../types/game";

export interface StoryPathStep {
  scene: GameScene;
  selectedChoice: GameChoice;
  statsAfterChoice: GameStats;
}

export interface StoryPath {
  id: string;
  gameId: string;
  ending: GameEnding;
  steps: StoryPathStep[];
  finalStats: GameStats;
  sceneCount: number;
}

interface TraversalState {
  currentSceneId: string;
  stats: GameStats;
  steps: StoryPathStep[];
  visitedSceneIds: Set<string>;
}

const MAX_PATHS = 100;
const MAX_DEPTH = 100;

function evaluateCondition(
  operator: string,
  currentValue: number,
  requiredValue: number,
): boolean {
  switch (operator) {
    case ">=":
      return currentValue >= requiredValue;

    case "<=":
      return currentValue <= requiredValue;

    case ">":
      return currentValue > requiredValue;

    case "<":
      return currentValue < requiredValue;

    case "==":
      return currentValue === requiredValue;

    case "!=":
      return currentValue !== requiredValue;

    default:
      return false;
  }
}

function isChoiceAvailable(choice: GameChoice, stats: GameStats): boolean {
  return (choice.conditions ?? []).every((condition) => {
    const currentValue = stats[condition.statId];

    if (!Number.isFinite(currentValue)) {
      return false;
    }

    return evaluateCondition(condition.operator, currentValue, condition.value);
  });
}

function applyChoiceEffects(
  game: Game,
  stats: GameStats,
  choice: GameChoice,
): GameStats | undefined {
  const nextStats = { ...stats };

  for (const [statId, effect] of Object.entries(choice.effects)) {
    const definition = game.stats.find((stat) => stat.id === statId);

    if (!definition || !Number.isFinite(effect)) {
      return undefined;
    }

    const currentValue = nextStats[statId];

    if (!Number.isFinite(currentValue)) {
      return undefined;
    }

    const nextValue = currentValue + effect;

    if (!Number.isFinite(nextValue)) {
      return undefined;
    }

    nextStats[statId] = Math.min(
      definition.max,
      Math.max(definition.min, nextValue),
    );
  }

  return nextStats;
}

function createInitialStats(game: Game): GameStats {
  const stats: GameStats = {};

  for (const definition of game.stats) {
    if (
      !Number.isFinite(definition.initialValue) ||
      !Number.isFinite(definition.min) ||
      !Number.isFinite(definition.max) ||
      definition.min > definition.max ||
      definition.initialValue < definition.min ||
      definition.initialValue > definition.max
    ) {
      throw new Error(`Invalid initial stat configuration: ${definition.id}`);
    }

    if (Object.prototype.hasOwnProperty.call(stats, definition.id)) {
      throw new Error(`Duplicate stat ID: ${definition.id}`);
    }

    stats[definition.id] = definition.initialValue;
  }

  return stats;
}

export function resolveStoryPaths(
  game: Game,
  targetEndingId: string,
): StoryPath[] {
  const targetEnding = game.endings.find(
    (ending) => ending.id === targetEndingId,
  );

  if (!targetEnding) {
    throw new Error("Selected ending does not exist.");
  }

  const startScene = game.scenes.find(
    (scene) => scene.id === game.startSceneId,
  );

  if (!startScene) {
    throw new Error("Game start scene does not exist.");
  }

  const initialStats = createInitialStats(game);

  const results: StoryPath[] = [];

  const stack: TraversalState[] = [
    {
      currentSceneId: startScene.id,
      stats: initialStats,
      steps: [],
      visitedSceneIds: new Set(),
    },
  ];

  while (stack.length > 0 && results.length < MAX_PATHS) {
    const current = stack.pop();

    if (!current) {
      continue;
    }

    if (current.steps.length >= MAX_DEPTH) {
      continue;
    }

    // Prevent cycles within the current route.
    if (current.visitedSceneIds.has(current.currentSceneId)) {
      continue;
    }

    const scene = game.scenes.find(
      (item) => item.id === current.currentSceneId,
    );

    if (!scene) {
      continue;
    }

    const visitedSceneIds = new Set(current.visitedSceneIds);

    visitedSceneIds.add(scene.id);

    const availableChoices = scene.choices.filter((choice) =>
      isChoiceAvailable(choice, current.stats),
    );

    for (const choice of availableChoices) {
      const nextStats = applyChoiceEffects(game, current.stats, choice);

      if (!nextStats) {
        continue;
      }

      const nextSteps: StoryPathStep[] = [
        ...current.steps,
        {
          scene,
          selectedChoice: choice,
          statsAfterChoice: nextStats,
        },
      ];

      // The selected choice reaches the target ending.
      if (choice.nextSceneId === targetEnding.id) {
        results.push({
          id: `path-${results.length + 1}`,
          gameId: game.id,
          ending: targetEnding,
          steps: nextSteps,
          finalStats: nextStats,
          sceneCount: nextSteps.length,
        });

        if (results.length >= MAX_PATHS) {
          break;
        }

        continue;
      }

      // Ignore choices leading to another ending.
      const reachesAnotherEnding = game.endings.some(
        (ending) => ending.id === choice.nextSceneId,
      );

      if (reachesAnotherEnding) {
        continue;
      }

      // Avoid cycles.
      if (visitedSceneIds.has(choice.nextSceneId)) {
        continue;
      }

      const nextSceneExists = game.scenes.some(
        (item) => item.id === choice.nextSceneId,
      );

      if (!nextSceneExists) {
        continue;
      }

      stack.push({
        currentSceneId: choice.nextSceneId,
        stats: nextStats,
        steps: nextSteps,
        visitedSceneIds,
      });
    }
  }

  return results;
}
