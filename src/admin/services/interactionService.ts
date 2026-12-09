import type { GameScene, InteractionConfig } from "../../types/game";

import { useGameStore } from "../stores/useGameStore";

export interface InteractionValidationResult {
  valid: boolean;
  error?: string;
}

// ==========================================
// RESOLVE EXISTING CONFIGURATION
// ==========================================

export function getSceneInteraction(scene: GameScene): InteractionConfig {
  if (scene.media?.type !== "video") {
    return {
      trigger: "immediate",
    };
  }

  if (scene.interaction) {
    return scene.interaction;
  }

  // Compatibility with legacy game data.

  if (scene.waitForMediaEnd === false) {
    return {
      trigger: "immediate",
    };
  }

  return {
    trigger: "media-end",
  };
}

// ==========================================
// VALIDATE CONFIGURATION
// ==========================================

export function validateInteraction(
  scene: GameScene,
  config: InteractionConfig,
  duration?: number,
): InteractionValidationResult {
  if (config.trigger === "immediate") {
    return {
      valid: true,
    };
  }

  if (scene.media?.type !== "video") {
    return {
      valid: false,
      error: "This interaction requires a video.",
    };
  }

  if (config.trigger === "media-end") {
    return {
      valid: true,
    };
  }

  if (config.trigger !== "timestamp") {
    return {
      valid: false,
      error: "Invalid interaction trigger.",
    };
  }

  const timestamp = config.timestamp;

  if (!Number.isFinite(timestamp) || timestamp < 0) {
    return {
      valid: false,
      error: "Timestamp must be a non-negative finite number.",
    };
  }

  if (duration === undefined || !Number.isFinite(duration) || duration <= 0) {
    return {
      valid: false,
      error: "Video duration must be available before saving a timestamp.",
    };
  }

  if (timestamp >= duration) {
    return {
      valid: false,
      error: "Timestamp must be less than the video duration.",
    };
  }

  return {
    valid: true,
  };
}

// ==========================================
// UPDATE SCENE INTERACTION
// ==========================================

export function updateSceneInteraction(
  gameId: string,
  sceneId: string,
  config: InteractionConfig,
  duration?: number,
): void {
  const game = useGameStore.getState().games.find((item) => item.id === gameId);

  if (!game) {
    throw new Error("Game not found.");
  }

  const scene = game.scenes.find((item) => item.id === sceneId);

  if (!scene) {
    throw new Error("Scene not found.");
  }

  const validation = validateInteraction(scene, config, duration);

  if (!validation.valid) {
    throw new Error(validation.error ?? "Invalid interaction configuration.");
  }

  useGameStore.setState((state) => ({
    games: state.games.map((item) =>
      item.id === gameId
        ? {
            ...item,

            scenes: item.scenes.map((currentScene) =>
              currentScene.id === sceneId
                ? {
                    ...currentScene,

                    interaction: {
                      ...config,
                    },

                    waitForMediaEnd: config.trigger !== "immediate",
                  }
                : currentScene,
            ),
          }
        : item,
    ),
  }));
}

// ==========================================
// COMPARE CONFIGURATIONS
// ==========================================

export function isSameInteraction(
  first: InteractionConfig,
  second: InteractionConfig,
): boolean {
  if (first.trigger !== second.trigger) {
    return false;
  }

  if (first.trigger === "timestamp" && second.trigger === "timestamp") {
    return first.timestamp === second.timestamp;
  }

  return true;
}

// ==========================================
// FORMAT VIDEO TIME
// ==========================================

export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "--:--";
  }

  const totalSeconds = Math.floor(seconds);

  const hours = Math.floor(totalSeconds / 3600);

  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const remainingSeconds = totalSeconds % 60;

  const formattedMinutes = String(minutes).padStart(2, "0");

  const formattedSeconds = String(remainingSeconds).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${formattedMinutes}:${formattedSeconds}`;
  }

  return `${formattedMinutes}:${formattedSeconds}`;
}
