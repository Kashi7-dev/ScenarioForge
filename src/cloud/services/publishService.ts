import type { Game } from "../../types/game";
import { gameRepository } from "../../persistence/repositories/gameRepository";
import { cloudMediaService } from "./cloudMediaService";
import { supabase } from "../../lib/supabase";

export interface PublishResult {
  gameId: string;
  slug: string;
  publishedUrl: string;
  uploadedMediaCount: number;
  publishedAt: string | null;
}

interface PublishApiResponse {
  game_id: string;
  slug: string;
  published_at: string | null;
  status: "published";
  error?: string;
}

function validateGame(game: Game): void {
  if (!game.id?.trim()) {
    throw new Error("Game ID is required.");
  }

  if (!game.title?.trim()) {
    throw new Error("Game title is required.");
  }

  if (!Array.isArray(game.scenes) || game.scenes.length === 0) {
    throw new Error("Game must contain at least one scene.");
  }

  if (!Array.isArray(game.endings)) {
    throw new Error("Game endings are invalid.");
  }

  const sceneIds = new Set(game.scenes.map((scene) => scene.id));

  if (!sceneIds.has(game.startSceneId)) {
    throw new Error("Game start scene does not exist.");
  }

  for (const scene of game.scenes) {
    if (!scene.id?.trim()) {
      throw new Error("A scene has an empty ID.");
    }

    for (const choice of scene.choices) {
      if (!sceneIds.has(choice.nextSceneId)) {
        const endingExists = game.endings.some(
          (ending) => ending.id === choice.nextSceneId,
        );

        if (!endingExists) {
          throw new Error(
            `Choice "${choice.text}" points to an unknown destination.`,
          );
        }
      }
    }
  }
}

async function getAccessToken(): Promise<string> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.access_token) {
    throw new Error("Your Admin session has expired. Please sign in again.");
  }

  return session.access_token;
}

export const publishService = {
  /**
   * Publish a local IndexedDB game through the secure Vercel API.
   * The original local game is never modified.
   */
  async publishGame(gameId: string): Promise<PublishResult> {
    if (!gameId?.trim()) {
      throw new Error("Game ID is required.");
    }

    const game = await gameRepository.getById(gameId);

    if (!game) {
      throw new Error(`Game not found: ${gameId}`);
    }

    validateGame(game);

    const prepared = await cloudMediaService.prepareGameForPublishing(game);

    const serializedSnapshot = JSON.stringify(prepared.snapshot);

    if (
      serializedSnapshot.includes("blob:") ||
      serializedSnapshot.includes("data:")
    ) {
      throw new Error(
        "The game snapshot contains a local or embedded media URL. Publishing was stopped.",
      );
    }

    const accessToken = await getAccessToken();

    const response = await fetch("/api/admin/publish", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        snapshot: prepared.snapshot,
      }),
    });

    const result = (await response.json()) as PublishApiResponse;

    if (!response.ok) {
      throw new Error(result.error ?? "Unable to publish game.");
    }

    if (!result.game_id || !result.slug || result.status !== "published") {
      throw new Error("Invalid publish API response.");
    }

    const publishedUrl = new URL(
      `/play/${encodeURIComponent(result.slug)}`,
      window.location.origin,
    ).toString();

    return {
      gameId: result.game_id,
      slug: result.slug,
      publishedUrl,
      uploadedMediaCount: prepared.uploadedMediaCount,
      publishedAt: result.published_at,
    };
  },

  /**
   * Unpublish will be migrated to the secure API
   * in the next step.
   */
  async unpublishGame(gameId: string): Promise<void> {
    if (!gameId?.trim()) {
      throw new Error("Game ID is required.");
    }

    const accessToken = await getAccessToken();

    const response = await fetch("/api/admin/unpublish", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        gameId,
      }),
    });

    const result = (await response.json()) as {
      game_id?: string;
      slug?: string;
      status?: string;
      error?: string;
    };

    if (!response.ok) {
      throw new Error(result.error ?? "Unable to unpublish game.");
    }

    if (result.game_id !== gameId || result.status !== "unpublished") {
      throw new Error("Invalid unpublish API response.");
    }
  },
};
