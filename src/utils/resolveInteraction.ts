import type { GameScene, InteractionConfig } from "../types/game";

export function resolveInteraction(scene: GameScene): InteractionConfig {
  // Image or empty media
  if (scene.media?.type !== "video") {
    return {
      trigger: "immediate",
    };
  }

  // New interaction configuration
  if (scene.interaction) {
    const config = scene.interaction;

    if (config.trigger === "timestamp") {
      if (!Number.isFinite(config.timestamp) || config.timestamp <= 0) {
        return {
          trigger: "media-end",
        };
      }
    }

    return config;
  }

  // Backward compatibility
  if (scene.waitForMediaEnd === false) {
    return {
      trigger: "immediate",
    };
  }

  return {
    trigger: "media-end",
  };
}
