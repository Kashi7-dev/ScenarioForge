import { MEDIA_CONFIG } from "../constants/mediaConfig";

import type { MediaAsset, MediaUrlFormData } from "../types/media";

import {
  detectMediaType,
  validateMediaFile,
  validateMediaUrlData,
} from "../utils/mediaValidation";

import { objectUrlManager } from "../../persistence/services/objectUrlManager";

// ==========================================
// CREATE MEDIA FROM LOCAL FILE
// ==========================================

export function createLocalMedia(file: File): MediaAsset {
  const validation = validateMediaFile(file);

  if (!validation.valid) {
    throw new Error(validation.error || "Invalid media file.");
  }

  const type = detectMediaType(file.type);

  if (!type) {
    throw new Error("Unsupported media type.");
  }

  const id = `media-${crypto.randomUUID()}`;

  const name =
    file.name.trim().slice(0, MEDIA_CONFIG.MAX_NAME_LENGTH) || "Untitled Media";

  const createdAt = new Date().toISOString();

  // Object URL Manager owns the local resource.

  const url = objectUrlManager.create(id, file);

  return {
    id,
    name,
    type,
    source: "local",
    url,
    mimeType: file.type,
    size: file.size,
    createdAt,
  };
}

// ==========================================
// CREATE MEDIA FROM URL
// ==========================================

export function createUrlMedia(data: MediaUrlFormData): MediaAsset {
  const validation = validateMediaUrlData(data);

  if (!validation.valid) {
    throw new Error(validation.error || "Invalid media URL.");
  }

  const url = data.url.trim();

  return {
    id: `media-${crypto.randomUUID()}`,

    name: data.name.trim(),

    type: data.type,

    source: url.startsWith("/") ? "public" : "remote",

    url,

    createdAt: new Date().toISOString(),
  };
}

// ==========================================
// RELEASE LOCAL MEDIA RESOURCE
// ==========================================

export function releaseMedia(media: MediaAsset): void {
  if (media.source !== "local") {
    return;
  }

  const managedUrl = objectUrlManager.get(media.id);

  if (managedUrl === media.url) {
    objectUrlManager.revoke(media.id);
  }
}

// ==========================================
// FORMAT FILE SIZE
// ==========================================

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return "Unknown size";
  }

  if (bytes === 0) {
    return "0 B";
  }

  const units = ["B", "KiB", "MiB", "GiB"];

  const index = Math.max(
    0,
    Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1),
  );

  const value = bytes / Math.pow(1024, index);

  return `${Number(value.toFixed(2))} ${units[index]}`;
}
