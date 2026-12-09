export const MEDIA_CONFIG = {
  MAX_IMAGE_SIZE: 10 * 1024 * 1024,

  MAX_VIDEO_SIZE: 100 * 1024 * 1024,

  MAX_NAME_LENGTH: 100,

  MAX_URL_LENGTH: 4096,

  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp", "image/gif"],

  ALLOWED_VIDEO_TYPES: ["video/mp4", "video/webm"],
} as const;

export const MEDIA_ACCEPT = [
  ...MEDIA_CONFIG.ALLOWED_IMAGE_TYPES,
  ...MEDIA_CONFIG.ALLOWED_VIDEO_TYPES,
].join(",");
