import type { GameScene } from "../../types/game";

export function generateSceneId(): string {
  return `scene-${crypto.randomUUID()}`;
}

export function createScene(): GameScene {
  return {
    id: generateSceneId(),

    title: "New Scene",

    description: "",

    interaction: {
      trigger: "immediate",
    },

    choices: [],
  };
}

export function duplicateScene(scene: GameScene): GameScene {
  const clonedScene = structuredClone(scene);

  return {
    ...clonedScene,

    id: generateSceneId(),

    title: `${scene.title} (Copy)`,

    choices: clonedScene.choices.map((choice) => ({
      ...choice,

      id: `choice-${crypto.randomUUID()}`,
    })),
  };
}
