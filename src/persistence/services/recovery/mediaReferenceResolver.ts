import type { GameMedia } from "../../../types/game";

import type { MediaAsset } from "../../../admin/types/media";

import type { MediaResolutionResult } from "./types";

export interface MediaReferenceIndex {
  byId: Map<string, MediaAsset>;

  byUrl: Map<string, MediaAsset[]>;
}

// ========================================
// BUILD REFERENCE INDEX
// ========================================

export function buildMediaRecoveryIndex(
  assets: readonly MediaAsset[],
): MediaReferenceIndex {
  const byId = new Map<string, MediaAsset>();

  const byUrl = new Map<string, MediaAsset[]>();

  for (const asset of assets) {
    if (byId.has(asset.id)) {
      throw new Error(`Duplicate media ID: ${asset.id}`);
    }

    byId.set(asset.id, asset);

    const matches = byUrl.get(asset.url) ?? [];

    matches.push(asset);

    byUrl.set(asset.url, matches);
  }

  return {
    byId,
    byUrl,
  };
}

// ========================================
// URL VALIDATION
// ========================================

function hasUnsafeUrlCharacters(url: string): boolean {
  if (/[\s\\]/.test(url)) {
    return true;
  }

  for (let i = 0; i < url.length; i += 1) {
    const code = url.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }

  return false;
}

function isExternalMediaUrl(url: string): boolean {
  if (!url || hasUnsafeUrlCharacters(url)) {
    return false;
  }

  if (url.startsWith("/") && !url.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(url);

    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

function isValidAssetUrl(asset: MediaAsset): boolean {
  if (asset.source === "local") {
    return asset.url.startsWith("blob:") && asset.url.length > 5;
  }

  return isExternalMediaUrl(asset.url);
}

// ========================================
// RESOLVE MATCHED ASSET
// ========================================

function resolveAsset(
  media: GameMedia,
  asset: MediaAsset,
): MediaResolutionResult {
  if (media.type !== asset.type) {
    return {
      status: "invalid",
      media,
      code: "MEDIA_TYPE_MISMATCH",
      message: `Media type mismatch for ${asset.name}.`,
    };
  }

  if (!isValidAssetUrl(asset)) {
    return {
      status: "invalid",
      media,
      code: "INVALID_MEDIA_URL",
      message: `Invalid URL for ${asset.name}.`,
    };
  }

  if (media.mediaId === asset.id && media.url === asset.url) {
    return {
      status: "unchanged",
      media,
    };
  }

  return {
    status: "recovered",

    media: {
      ...media,

      mediaId: asset.id,

      url: asset.url,
    },
  };
}

// ========================================
// RESOLVE MEDIA REFERENCE
// ========================================

export function resolveMediaReference(
  media: GameMedia,
  index: MediaReferenceIndex,
): MediaResolutionResult {
  // Priority 1: Stable Media ID
  if (media.mediaId) {
    const asset = index.byId.get(media.mediaId);

    if (!asset) {
      return {
        status: "missing",
        media,
        code: "MEDIA_NOT_FOUND",
        message: `Media asset not found: ${media.mediaId}`,
      };
    }

    return resolveAsset(media, asset);
  }

  // Priority 2: Legacy URL matching
  const matches = index.byUrl.get(media.url) ?? [];

  if (matches.length > 1) {
    return {
      status: "invalid",
      media,
      code: "AMBIGUOUS_MEDIA_REFERENCE",
      message: "Multiple assets match the media URL.",
    };
  }

  if (matches.length === 1) {
    return resolveAsset(media, matches[0]);
  }

  // Priority 3: Unrecoverable legacy Blob
  if (media.url.startsWith("blob:")) {
    return {
      status: "missing",
      media,
      code: "LEGACY_BLOB_REFERENCE",
      message:
        "Legacy Blob URL cannot be recovered without a matching Media ID.",
    };
  }

  // Priority 4: Standalone external media
  if (isExternalMediaUrl(media.url)) {
    return {
      status: "unchanged",
      media,
    };
  }

  return {
    status: "invalid",
    media,
    code: "INVALID_MEDIA_URL",
    message: "The media reference contains an invalid URL.",
  };
}
