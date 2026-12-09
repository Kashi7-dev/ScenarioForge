import type { Game, GameMedia } from "../../types/game";
import type { MediaAsset } from "../types/media";

// ==========================================
// TYPES
// ==========================================

export interface MediaReference {
  gameId: string;
  gameTitle: string;
  nodeId: string;
  nodeTitle: string;
  nodeType: "scene" | "ending";
  media: GameMedia;
}

export interface MediaUsageSummary {
  totalAssets: number;
  usedAssets: number;
  unusedAssets: number;
  totalReferences: number;
}

// ==========================================
// COLLECT REFERENCES
// ==========================================

export function collectMediaReferences(games: Game[]): MediaReference[] {
  const references: MediaReference[] = [];

  for (const game of games) {
    for (const scene of game.scenes) {
      if (!scene.media) continue;

      references.push({
        gameId: game.id,
        gameTitle: game.title,
        nodeId: scene.id,
        nodeTitle: scene.title,
        nodeType: "scene",
        media: scene.media,
      });
    }

    for (const ending of game.endings) {
      if (!ending.media) continue;

      references.push({
        gameId: game.id,
        gameTitle: game.title,
        nodeId: ending.id,
        nodeTitle: ending.title,
        nodeType: "ending",
        media: ending.media,
      });
    }
  }

  return references;
}

// ==========================================
// REFERENCE INDEX
// ==========================================

/**
 * Legacy URL-based index.
 * Retained for compatibility with existing callers.
 */
export function buildMediaReferenceIndex(
  games: Game[],
): Map<string, MediaReference[]> {
  const index = new Map<string, MediaReference[]>();

  for (const reference of collectMediaReferences(games)) {
    const url = reference.media.url;
    const existing = index.get(url) ?? [];

    existing.push(reference);
    index.set(url, existing);
  }

  return index;
}

// ==========================================
// LOOKUP REFERENCES
// ==========================================

/**
 * Legacy URL-based lookup.
 */
export function getMediaReferences(
  games: Game[],
  url: string,
): MediaReference[] {
  return buildMediaReferenceIndex(games).get(url) ?? [];
}

/**
 * Finds references for a specific asset.
 * mediaId is authoritative when present.
 * URL fallback is only for legacy references.
 */
export function getMediaReferencesForAsset(
  games: Game[],
  asset: MediaAsset,
): MediaReference[] {
  return collectMediaReferences(games).filter((reference) => {
    const mediaId = reference.media.mediaId;

    return mediaId ? mediaId === asset.id : reference.media.url === asset.url;
  });
}

// ==========================================
// INTERNAL ASSET INDEX
// ==========================================

function buildAssetReferenceIndex(
  games: Game[],
  assets: MediaAsset[],
): Map<string, MediaReference[]> {
  const references = collectMediaReferences(games);
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  const assetsByUrl = new Map(assets.map((asset) => [asset.url, asset]));
  const index = new Map<string, MediaReference[]>();

  for (const reference of references) {
    const mediaId = reference.media.mediaId;

    const asset = mediaId
      ? assetsById.get(mediaId)
      : assetsByUrl.get(reference.media.url);

    if (!asset) continue;

    const existing = index.get(asset.id) ?? [];
    existing.push(reference);
    index.set(asset.id, existing);
  }

  return index;
}

// ==========================================
// UNUSED MEDIA
// ==========================================

export function getUnusedMedia(
  games: Game[],
  assets: MediaAsset[],
): MediaAsset[] {
  const index = buildAssetReferenceIndex(games, assets);

  return assets.filter((asset) => !index.has(asset.id));
}

// ==========================================
// USAGE SUMMARY
// ==========================================

export function getMediaUsageSummary(
  games: Game[],
  assets: MediaAsset[],
): MediaUsageSummary {
  const index = buildAssetReferenceIndex(games, assets);

  const usedAssets = index.size;

  let totalReferences = 0;

  for (const references of index.values()) {
    totalReferences += references.length;
  }

  return {
    totalAssets: assets.length,
    usedAssets,
    unusedAssets: assets.length - usedAssets,
    totalReferences,
  };
}
