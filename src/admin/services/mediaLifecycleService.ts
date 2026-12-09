import type { Game } from "../../types/game";

import type { MediaAsset } from "../types/media";

import { useGameStore } from "../stores/useGameStore";

import { useMediaStore } from "../stores/useMediaStore";

import {
  collectMediaReferences,
  getMediaReferencesForAsset,
} from "./mediaReferenceService";

import { validateMediaUrl } from "../utils/mediaValidation";

import { objectUrlManager } from "../../persistence/services/objectUrlManager";

// ==========================================
// TYPES
// ==========================================

export interface MediaIntegrityIssue {
  code:
    | "UNREGISTERED_MEDIA"
    | "MISSING_LOCAL_MEDIA"
    | "INVALID_MEDIA_URL"
    | "MEDIA_TYPE_MISMATCH"
    | "MISSING_MEDIA_REFERENCE"
    | "STALE_MEDIA_REFERENCE"
    | "AMBIGUOUS_MEDIA_REFERENCE";

  severity: "warning" | "error";

  gameId: string;

  nodeId: string;

  nodeTitle: string;

  nodeType: "scene" | "ending";

  message: string;
}

export interface MediaSyncResult {
  imported: number;
  skipped: number;
  errors: string[];
}

export interface MediaCleanupResult {
  deleted: number;
  errors: string[];
}

// ==========================================
// CHECK MEDIA INTEGRITY
// ==========================================

export function checkMediaIntegrity(
  games: Game[],
  assets: MediaAsset[],
): MediaIntegrityIssue[] {
  const issues: MediaIntegrityIssue[] = [];

  const assetIdIndex = new Map(assets.map((asset) => [asset.id, asset]));

  const assetUrlIndex = new Map<string, MediaAsset[]>();

  for (const asset of assets) {
    const matches = assetUrlIndex.get(asset.url) ?? [];

    matches.push(asset);

    assetUrlIndex.set(asset.url, matches);
  }

  const references = collectMediaReferences(games);

  for (const reference of references) {
    const { media } = reference;

    const context = {
      gameId: reference.gameId,
      nodeId: reference.nodeId,
      nodeTitle: reference.nodeTitle,
      nodeType: reference.nodeType,
    };

    const urlMatches = assetUrlIndex.get(media.url) ?? [];

    if (!media.mediaId && urlMatches.length > 1) {
      issues.push({
        ...context,
        code: "AMBIGUOUS_MEDIA_REFERENCE",
        severity: "error",
        message: "Multiple media assets match this URL.",
      });

      continue;
    }

    // Prefer stable Media ID.
    // Use URL matching only for legacy media.

    const asset = media.mediaId
      ? assetIdIndex.get(media.mediaId)
      : urlMatches[0];

    // ======================================
    // CHECK STABLE MEDIA REFERENCE
    // ======================================

    if (media.mediaId && !asset) {
      issues.push({
        ...context,
        code: "MISSING_MEDIA_REFERENCE",
        severity: "error",
        message: `Media asset not found: ${media.mediaId}`,
      });

      continue;
    }

    // ======================================
    // CHECK MEDIA TYPE
    // ======================================

    if (asset && asset.type !== media.type) {
      issues.push({
        ...context,
        code: "MEDIA_TYPE_MISMATCH",
        severity: "error",
        message:
          "The node media type does not match " + "the registered asset type.",
      });

      continue;
    }

    // ======================================
    // CHECK STALE URL
    // ======================================

    if (asset && asset.url !== media.url) {
      issues.push({
        ...context,
        code: "STALE_MEDIA_REFERENCE",
        severity: "error",
        message:
          "The media URL is outdated. " + "Reference recovery is required.",
      });

      continue;
    }

    // ======================================
    // CHECK LOCAL MEDIA
    // ======================================

    if (media.url.startsWith("blob:") || asset?.source === "local") {
      const isManaged =
        asset?.source === "local" &&
        objectUrlManager.get(asset.id) === media.url &&
        objectUrlManager.has(asset.id);

      if (!isManaged) {
        issues.push({
          ...context,
          code: "MISSING_LOCAL_MEDIA",
          severity: "error",
          message:
            "Local media is missing or is not " +
            "managed by the Object URL Manager.",
        });
      }

      continue;
    }

    // ======================================
    // CHECK PUBLIC / REMOTE URL
    // ======================================

    const validation = validateMediaUrl(media.url);

    if (!validation.valid) {
      issues.push({
        ...context,
        code: "INVALID_MEDIA_URL",
        severity: "error",
        message: validation.error ?? "Invalid media URL.",
      });

      continue;
    }

    // ======================================
    // CHECK UNREGISTERED MEDIA
    // ======================================

    if (!asset) {
      issues.push({
        ...context,
        code: "UNREGISTERED_MEDIA",
        severity: "warning",
        message:
          "This media has not been registered " + "in the Media Library.",
      });
    }
  }

  return issues;
}

// ==========================================
// SYNCHRONIZE GAME MEDIA
// ==========================================

export async function syncGameMedia(gameId: string): Promise<MediaSyncResult> {
  const game = useGameStore.getState().games.find((item) => item.id === gameId);

  if (!game) {
    throw new Error("Game not found.");
  }

  const result: MediaSyncResult = {
    imported: 0,
    skipped: 0,
    errors: [],
  };

  const references = collectMediaReferences([game]);

  for (const reference of references) {
    const { media } = reference;

    const store = useMediaStore.getState();

    const existingAsset = media.mediaId
      ? store.getMediaById(media.mediaId)
      : store.getMediaByUrl(media.url);

    // Do not silently replace a missing
    // stable Media ID with another asset.

    if (media.mediaId && !existingAsset) {
      result.errors.push(
        `${reference.nodeTitle}: ` +
          `Media asset not found (${media.mediaId}).`,
      );

      continue;
    }

    if (existingAsset) {
      if (existingAsset.type !== media.type) {
        result.errors.push(`${reference.nodeTitle}: Media type mismatch.`);
      } else if (existingAsset.url !== media.url) {
        result.errors.push(
          `${reference.nodeTitle}: ` + "Reference recovery is required.",
        );
      } else {
        result.skipped++;
      }

      continue;
    }

    // Local Blob URLs cannot be imported
    // without their original binary data.

    if (media.url.startsWith("blob:")) {
      result.errors.push(
        `${reference.nodeTitle}: ` +
          "Unmanaged local media cannot be imported.",
      );

      continue;
    }

    try {
      const cleanUrl = media.url.split(/[?#]/)[0];

      const filename = cleanUrl.split("/").pop();

      const name = (filename || `${reference.nodeTitle} media`).slice(0, 100);

      await useMediaStore.getState().addUrlMedia({
        name,
        type: media.type,
        url: media.url,
      });

      result.imported++;
    } catch (error) {
      result.errors.push(
        `${reference.nodeTitle}: ${
          error instanceof Error ? error.message : "Unable to import media."
        }`,
      );
    }
  }

  return result;
}

// ==========================================
// DELETE UNUSED MEDIA
// ==========================================

export async function cleanupUnusedMedia(
  confirmedAssetIds: string[],
): Promise<MediaCleanupResult> {
  const result: MediaCleanupResult = {
    deleted: 0,
    errors: [],
  };

  const confirmedIds = new Set(confirmedAssetIds);

  for (const mediaId of confirmedIds) {
    // Always retrieve the latest asset.

    const asset = useMediaStore.getState().getMediaById(mediaId);

    if (!asset) {
      result.errors.push(`Media asset (${mediaId}) no longer exists.`);

      continue;
    }

    // Always retrieve the latest game state.

    const games = useGameStore.getState().games;

    // Check references using stable Media ID.
    // URL fallback is only for legacy references.

    const references = getMediaReferencesForAsset(games, asset);

    if (references.length > 0) {
      result.errors.push(
        `${asset.name}: Media is currently in use ` +
          `(${references.length} reference(s)).`,
      );

      continue;
    }

    // Delete through Media Store.
    // Media Store performs another reference check.

    try {
      await useMediaStore.getState().deleteMedia(asset.id);

      result.deleted++;
    } catch (error) {
      result.errors.push(
        `${asset.name}: ${
          error instanceof Error ? error.message : "Unable to delete media."
        }`,
      );
    }
  }

  return result;
}
