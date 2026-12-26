import type { Game, GameMedia, GameScene } from "../../types/game";

import type { ValidationIssue } from "../types";

import { VALIDATION_CODES as CODES } from "../constants";

// ==========================================
// MEDIA LOCATION
// ==========================================

interface MediaLocation {
  gameId: string;

  sceneId?: string;

  endingId?: string;
}

// ==========================================
// VALIDATE MEDIA URL
// ==========================================

function hasInvalidUrlChars(url: string): boolean {
  for (let i = 0; i < url.length; i += 1) {
    const code = url.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f || url[i] === "\\") {
      return true;
    }
  }

  return false;
}

function isSupportedMediaUrl(value: string): boolean {
  if (typeof value !== "string") {
    return false;
  }

  const url = value.trim();

  if (!url) {
    return false;
  }

  // Reject whitespace, control characters
  // and backslashes.

  if (hasInvalidUrlChars(url)) {
    return false;
  }

  // Public assets.

  if (url.startsWith("/") && !url.startsWith("//")) {
    return true;
  }

  // Temporary local media.

  if (url.startsWith("blob:")) {
    try {
      return new URL(url).protocol === "blob:";
    } catch {
      return false;
    }
  }

  // Remote media.

  try {
    const parsed = new URL(url);

    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

// ==========================================
// VALIDATE MEDIA
// ==========================================

function validateMedia(
  media: GameMedia | undefined,

  location: MediaLocation,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!media) {
    return issues;
  }

  const category = location.sceneId !== undefined ? "scene" : "ending";

  if (media.type !== "image" && media.type !== "video") {
    issues.push({
      ...location,

      category,

      severity: "error",

      code: CODES.INVALID_MEDIA_TYPE,

      message: "Unsupported media type.",

      suggestion: "Select an image or video asset.",
    });
  }

  if (!isSupportedMediaUrl(media.url)) {
    issues.push({
      ...location,

      category,

      severity: "error",

      code: CODES.INVALID_MEDIA_URL,

      message: "The media URL is invalid.",

      suggestion: "Assign a valid public or remote media asset.",
    });

    return issues;
  }

  if (media.url.trim().startsWith("blob:")) {
    issues.push({
      ...location,

      category,

      severity: "warning",

      code: CODES.TEMPORARY_MEDIA_URL,

      message: "This media uses a temporary local Object URL.",

      suggestion: "Persist or upload the media before distributing the game.",
    });
  }

  return issues;
}

// ==========================================
// VALIDATE INTERACTION
// ==========================================

function validateInteraction(
  gameId: string,

  scene: GameScene,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const location = {
    gameId,

    sceneId: scene.id,

    category: "scene" as const,
  };

  const hasVideo = scene.media?.type === "video";

  const interaction =
    scene.interaction ??
    (hasVideo && scene.waitForMediaEnd !== false
      ? { trigger: "media-end" as const }
      : { trigger: "immediate" as const });

  if (
    interaction.trigger !== "immediate" &&
    interaction.trigger !== "media-end" &&
    interaction.trigger !== "timestamp"
  ) {
    issues.push({
      ...location,

      severity: "error",

      code: CODES.INVALID_INTERACTION_TRIGGER,

      message: "The interaction trigger is invalid.",

      suggestion: "Select a supported interaction trigger.",
    });

    return issues;
  }

  if (interaction.trigger !== "immediate" && !hasVideo) {
    issues.push({
      ...location,

      severity: "error",

      code: CODES.INTERACTION_REQUIRES_VIDEO,

      message: "This interaction trigger requires video media.",

      suggestion: "Assign a video or use the immediate trigger.",
    });
  }

  if (interaction.trigger === "timestamp") {
    const timestamp = interaction.timestamp;

    if (!Number.isFinite(timestamp) || timestamp < 0) {
      issues.push({
        ...location,

        severity: "error",

        code: CODES.INVALID_INTERACTION_TIMESTAMP,

        message: "The interaction timestamp is invalid.",

        suggestion: "Enter a finite, non-negative timestamp.",
      });
    } else if (hasVideo) {
      issues.push({
        ...location,

        severity: "warning",

        code: CODES.TIMESTAMP_DURATION_UNVERIFIED,

        message:
          "The timestamp has not been verified against the current video duration.",

        suggestion:
          "Open the Interaction Editor and verify that the timestamp is within the video duration.",
      });
    }
  }

  return issues;
}

// ==========================================
// PUBLIC MEDIA VALIDATION RULE
// ==========================================

export function validateMediaRules(game: Game): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const scene of game.scenes) {
    issues.push(
      ...validateMedia(scene.media, {
        gameId: game.id,

        sceneId: scene.id,
      }),
    );

    issues.push(...validateInteraction(game.id, scene));
  }

  for (const ending of game.endings) {
    issues.push(
      ...validateMedia(ending.media, {
        gameId: game.id,

        endingId: ending.id,
      }),
    );
  }

  return issues;
}
