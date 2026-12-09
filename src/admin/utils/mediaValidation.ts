import { MEDIA_CONFIG } from "../constants/mediaConfig";

import type {
  MediaType,
  MediaValidationResult,
  MediaUrlFormData,
} from "../types/media";

// ==========================================
// DETECT MEDIA TYPE
// ==========================================

export function detectMediaType(mimeType: string): MediaType | null {
  const normalizedType = mimeType.trim().toLowerCase();

  const imageTypes: readonly string[] = MEDIA_CONFIG.ALLOWED_IMAGE_TYPES;

  const videoTypes: readonly string[] = MEDIA_CONFIG.ALLOWED_VIDEO_TYPES;

  if (imageTypes.includes(normalizedType)) {
    return "image";
  }

  if (videoTypes.includes(normalizedType)) {
    return "video";
  }

  return null;
}

// ==========================================
// VALIDATE MEDIA NAME
// ==========================================

export function validateMediaName(name: string): MediaValidationResult {
  const normalizedName = name.trim();

  if (!normalizedName) {
    return {
      valid: false,
      error: "Media name is required.",
    };
  }

  if (normalizedName.length > MEDIA_CONFIG.MAX_NAME_LENGTH) {
    return {
      valid: false,
      error: "Media name is too long.",
    };
  }

  return { valid: true };
}

// ==========================================
// VALIDATE LOCAL FILE
// ==========================================

export function validateMediaFile(file: File): MediaValidationResult {
  const type = detectMediaType(file.type);

  if (!type) {
    return {
      valid: false,
      error: "Unsupported media format.",
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: "The selected file is empty.",
    };
  }

  const maxSize =
    type === "image"
      ? MEDIA_CONFIG.MAX_IMAGE_SIZE
      : MEDIA_CONFIG.MAX_VIDEO_SIZE;

  if (file.size > maxSize) {
    return {
      valid: false,
      error:
        type === "image"
          ? "Image must not exceed 10 MiB."
          : "Video must not exceed 100 MiB.",
    };
  }

  return { valid: true };
}

// ==========================================
// VALIDATE MEDIA URL
// ==========================================

export function validateMediaUrl(url: string): MediaValidationResult {
  const normalizedUrl = url.trim();

  if (!normalizedUrl) {
    return {
      valid: false,
      error: "Media URL is required.",
    };
  }

  if (normalizedUrl.length > MEDIA_CONFIG.MAX_URL_LENGTH) {
    return {
      valid: false,
      error: "Media URL is too long.",
    };
  }

  // Allow public assets in the current application.
  if (
    normalizedUrl.startsWith("/") &&
    !normalizedUrl.startsWith("//") &&
    !normalizedUrl.includes("\\")
  ) {
    return { valid: true };
  }

  try {
    const parsedUrl = new URL(normalizedUrl);

    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      return {
        valid: false,
        error: "Only HTTP and HTTPS URLs are supported.",
      };
    }

    if (parsedUrl.username || parsedUrl.password) {
      return {
        valid: false,
        error: "URLs containing credentials are not supported.",
      };
    }

    return { valid: true };
  } catch {
    return {
      valid: false,
      error: "Invalid media URL.",
    };
  }
}

// ==========================================
// VALIDATE URL FORM
// ==========================================

export function validateMediaUrlData(
  data: MediaUrlFormData,
): MediaValidationResult {
  const nameResult = validateMediaName(data.name);

  if (!nameResult.valid) {
    return nameResult;
  }

  if (data.type !== "image" && data.type !== "video") {
    return {
      valid: false,
      error: "Invalid media type.",
    };
  }

  return validateMediaUrl(data.url);
}
