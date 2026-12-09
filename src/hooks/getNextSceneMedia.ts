import type { Game, GameScene, GameMedia } from "../types/game";

export function getNextSceneMedia(
  game: Game,
  currentScene: GameScene,
): GameMedia[] {
  const result: GameMedia[] = [];

  const visited = new Set<string>();

  for (const choice of currentScene.choices) {
    const nextNodeId = choice.nextSceneId;

    // Find next scene
    const nextScene = game.scenes.find((scene) => scene.id === nextNodeId);

    // Find ending
    const nextEnding = game.endings.find((ending) => ending.id === nextNodeId);

    const media = nextScene?.media ?? nextEnding?.media;

    if (!media) continue;

    const key = `${media.type}:${media.url}`;

    // Avoid duplicate media
    if (visited.has(key)) continue;

    visited.add(key);

    result.push(media);
  }

  return result;
}
