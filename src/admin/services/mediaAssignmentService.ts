import type { Game, GameMedia, InteractionConfig } from "../../types/game";

import type { MediaAsset } from "../types/media";

import { useGameStore } from "../stores/useGameStore";

import { useMediaStore } from "../stores/useMediaStore";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function requireGame(gameId: string): Game {
  const game = useGameStore.getState().games.find((item) => item.id === gameId);

  if (!game) {
    throw new Error("Game not found.");
  }

  return game;
}

function requireMedia(mediaId: string): MediaAsset {
  const asset = useMediaStore.getState().getMediaById(mediaId);

  if (!asset) {
    throw new Error("Media asset not found.");
  }

  return asset;
}

// Convert MediaAsset into a stable GameMedia reference.

function toGameMedia(asset: MediaAsset, current?: GameMedia): GameMedia {
  const sameAsset =
    current?.mediaId === asset.id && current?.type === asset.type;

  return {
    type: asset.type,
    url: asset.url,
    mediaId: asset.id,

    ...(sameAsset && current?.display
      ? { display: { ...current.display } }
      : {}),
  };
}

function getDefaultInteraction(media?: GameMedia): InteractionConfig {
  if (media?.type === "video") {
    return {
      trigger: "media-end",
    };
  }

  return {
    trigger: "immediate",
  };
}

// ==========================================
// MEDIA REFERENCE COMPARISON
// ==========================================

function isSameMediaReference(current?: GameMedia, next?: GameMedia): boolean {
  if (!current || !next) {
    return false;
  }

  return (
    current.mediaId === next.mediaId &&
    current.type === next.type &&
    current.url === next.url
  );
}

function isSameMediaAsset(current?: GameMedia, next?: GameMedia): boolean {
  if (!current || !next) {
    return false;
  }

  if (current.type !== next.type) {
    return false;
  }

  // Prefer stable Media ID comparison.
  if (current.mediaId && next.mediaId) {
    return current.mediaId === next.mediaId;
  }

  // Backward compatibility for legacy references.
  return current.url === next.url;
}

// ==========================================
// ASSIGN MEDIA TO SCENE
// ==========================================

export function assignSceneMedia(
  gameId: string,
  sceneId: string,
  mediaId: string,
): void {
  const game = requireGame(gameId);

  const scene = game.scenes.find((item) => item.id === sceneId);

  if (!scene) {
    throw new Error("Scene not found.");
  }

  const asset = requireMedia(mediaId);

  const media = toGameMedia(asset, scene.media);

  // No changes are required when the
  // complete media reference is identical.

  if (isSameMediaReference(scene.media, media)) {
    return;
  }

  // Preserve interaction settings when
  // updating the same underlying media asset.

  const preserveInteraction = isSameMediaAsset(scene.media, media);

  useGameStore.setState((state) => ({
    games: state.games.map((item) =>
      item.id === gameId
        ? {
            ...item,

            scenes: item.scenes.map((currentScene) => {
              if (currentScene.id !== sceneId) {
                return currentScene;
              }

              // Update Media ID or Object URL
              // without resetting interaction.

              if (preserveInteraction) {
                return {
                  ...currentScene,
                  media,
                };
              }

              // A different media asset requires
              // a new default interaction.

              return {
                ...currentScene,

                media,

                interaction: getDefaultInteraction(media),

                waitForMediaEnd: media.type === "video",
              };
            }),
          }
        : item,
    ),
  }));
}

// ==========================================
// REMOVE MEDIA FROM SCENE
// ==========================================

export function removeSceneMedia(gameId: string, sceneId: string): void {
  const game = requireGame(gameId);

  const scene = game.scenes.find((item) => item.id === sceneId);

  if (!scene) {
    throw new Error("Scene not found.");
  }

  useGameStore.setState((state) => ({
    games: state.games.map((item) =>
      item.id === gameId
        ? {
            ...item,

            scenes: item.scenes.map((currentScene) => {
              if (currentScene.id !== sceneId) {
                return currentScene;
              }

              const updatedScene = {
                ...currentScene,
              };

              delete updatedScene.media;

              updatedScene.interaction = {
                trigger: "immediate",
              };

              updatedScene.waitForMediaEnd = false;

              return updatedScene;
            }),
          }
        : item,
    ),
  }));
}

// ==========================================
// ASSIGN MEDIA TO ENDING
// ==========================================

export function assignEndingMedia(
  gameId: string,
  endingId: string,
  mediaId: string,
): void {
  const game = requireGame(gameId);

  const ending = game.endings.find((item) => item.id === endingId);

  if (!ending) {
    throw new Error("Ending not found.");
  }

  const asset = requireMedia(mediaId);

  const media = toGameMedia(asset);

  // Avoid unnecessary state updates.

  if (isSameMediaReference(ending.media, media)) {
    return;
  }

  useGameStore.setState((state) => ({
    games: state.games.map((item) =>
      item.id === gameId
        ? {
            ...item,

            endings: item.endings.map((currentEnding) =>
              currentEnding.id === endingId
                ? {
                    ...currentEnding,
                    media,
                  }
                : currentEnding,
            ),
          }
        : item,
    ),
  }));
}

// ==========================================
// REMOVE MEDIA FROM ENDING
// ==========================================

export function removeEndingMedia(gameId: string, endingId: string): void {
  const game = requireGame(gameId);

  const ending = game.endings.find((item) => item.id === endingId);

  if (!ending) {
    throw new Error("Ending not found.");
  }

  useGameStore.setState((state) => ({
    games: state.games.map((item) =>
      item.id === gameId
        ? {
            ...item,

            endings: item.endings.map((currentEnding) => {
              if (currentEnding.id !== endingId) {
                return currentEnding;
              }

              const updatedEnding = {
                ...currentEnding,
              };

              delete updatedEnding.media;

              return updatedEnding;
            }),
          }
        : item,
    ),
  }));
}
// ==========================================
// UPDATE SCENE MEDIA DISPLAY SETTINGS
// ==========================================

import type { MediaDisplaySettings } from "../../types/game";

export function updateSceneMediaDisplay(
  gameId: string,
  sceneId: string,
  display: MediaDisplaySettings,
): void {
  const game = requireGame(gameId);

  const scene = game.scenes.find((item) => item.id === sceneId);

  if (!scene) {
    throw new Error("Scene not found.");
  }

  if (!scene.media) {
    throw new Error("Scene has no assigned media.");
  }

  const positionX = Math.min(100, Math.max(0, display.positionX ?? 50));

  const positionY = Math.min(100, Math.max(0, display.positionY ?? 50));

  const zoom = Math.min(2, Math.max(1, display.zoom ?? 1));

  if (
    display.fit !== undefined &&
    display.fit !== "cover" &&
    display.fit !== "contain"
  ) {
    throw new Error("Invalid media fit mode.");
  }

  useGameStore.setState((state) => ({
    games: state.games.map((item) =>
      item.id === gameId
        ? {
            ...item,
            scenes: item.scenes.map((currentScene) =>
              currentScene.id === sceneId && currentScene.media
                ? {
                    ...currentScene,
                    media: {
                      ...currentScene.media,
                      display: {
                        fit: display.fit ?? "cover",
                        positionX,
                        positionY,
                        zoom,
                      },
                    },
                  }
                : currentScene,
            ),
          }
        : item,
    ),
  }));
}
