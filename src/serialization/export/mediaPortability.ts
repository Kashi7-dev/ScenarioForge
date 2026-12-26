import type { Game, GameMedia } from "../../types/game";

import type {
  MediaPortabilityItem,
  MediaPortabilityReport,
  MediaPortabilityStatus,
} from "./types";

// ==========================================
// URL CLASSIFICATION
// ==========================================

interface UrlClassification {
  status: MediaPortabilityStatus;
  message: string;
}

function hasInvalidUrlCharacters(url: string): boolean {
  for (let i = 0; i < url.length; i += 1) {
    const code = url.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f || url[i] === "\\") {
      return true;
    }
  }

  return false;
}

export function classifyMediaUrl(url: string): UrlClassification {
  if (!url || url !== url.trim() || hasInvalidUrlCharacters(url)) {
    return {
      status: "non-portable",
      message: "Media URL is invalid.",
    };
  }

  if (url.toLowerCase().startsWith("blob:")) {
    return {
      status: "non-portable",
      message:
        "Local Blob URLs cannot be transferred between browser sessions.",
    };
  }

  if (url.toLowerCase().startsWith("data:")) {
    return {
      status: "non-portable",
      message:
        "Embedded Data URLs are not supported by the current export format.",
    };
  }

  // Public assets.

  if (url.startsWith("/") && !url.startsWith("//")) {
    return {
      status: "environment-dependent",
      message: "The destination environment must contain this public asset.",
    };
  }

  // Remote assets.

  try {
    const parsedUrl = new URL(url);

    const isHttp =
      parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";

    if (isHttp && !parsedUrl.username && !parsedUrl.password) {
      return {
        status: "portable",
        message: "Remote URL can be exported. Availability is not verified.",
      };
    }
  } catch {
    // Invalid or unsupported URL.
  }

  return {
    status: "non-portable",
    message:
      "Unsupported media URL. Use an HTTP(S) URL or a public asset path.",
  };
}

// ==========================================
// MEDIA ITEM ANALYSIS
// ==========================================

function analyzeMediaItem(
  nodeId: string,
  nodeTitle: string,
  nodeType: "scene" | "ending",
  media: GameMedia,
): MediaPortabilityItem {
  const classification = classifyMediaUrl(media.url);

  return {
    nodeId,
    nodeTitle,
    nodeType,

    mediaType: media.type,
    url: media.url,

    ...classification,
  };
}

// ==========================================
// GAME MEDIA ANALYSIS
// ==========================================

export function analyzeMediaPortability(game: Game): MediaPortabilityReport {
  const items: MediaPortabilityItem[] = [];

  for (const scene of game.scenes) {
    if (scene.media) {
      items.push(analyzeMediaItem(scene.id, scene.title, "scene", scene.media));
    }
  }

  for (const ending of game.endings) {
    if (ending.media) {
      items.push(
        analyzeMediaItem(ending.id, ending.title, "ending", ending.media),
      );
    }
  }

  const portableCount = items.filter(
    (item) => item.status === "portable",
  ).length;

  const environmentDependentCount = items.filter(
    (item) => item.status === "environment-dependent",
  ).length;

  const nonPortableCount = items.filter(
    (item) => item.status === "non-portable",
  ).length;

  return {
    items,

    totalReferences: items.length,
    portableCount,
    environmentDependentCount,
    nonPortableCount,

    canExport: nonPortableCount === 0,

    isFullyPortable: nonPortableCount === 0 && environmentDependentCount === 0,
  };
}
