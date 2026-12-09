import { useEffect } from "react";

import type { Game, GameScene } from "../types/game";

import { mediaPreloader } from "../services/MediaPreloader";

import { getNextSceneMedia } from "../utils/getNextSceneMedia";

import { shouldPreloadMedia } from "../utils/networkPolicy";

export function useMediaPreload(
  game: Game,
  currentScene?: GameScene | null,
): void {
  useEffect(() => {
    if (!currentScene) {
      mediaPreloader.clear();
      return;
    }

    if (!shouldPreloadMedia()) {
      mediaPreloader.clear();
      return;
    }

    const nextMedia = getNextSceneMedia(game, currentScene).slice(0, 2);

    // Keep current media and next possible media
    const retainedMedia = currentScene.media
      ? [currentScene.media, ...nextMedia]
      : nextMedia;

    mediaPreloader.retainOnly(retainedMedia);

    let cancelled = false;

    // Give current media priority
    const timer = setTimeout(async () => {
      for (const media of nextMedia) {
        if (cancelled || !shouldPreloadMedia()) {
          break;
        }

        await mediaPreloader.preload(media);
      }

      if (!cancelled && import.meta.env.DEV) {
        console.debug(
          "[ScenarioForge] Media preload",
          mediaPreloader.getCacheInfo(),
        );
      }
    }, 1500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [game, currentScene]);

  // Clear registry when player unmounts
  useEffect(() => {
    return () => {
      mediaPreloader.clear();
    };
  }, []);
}
