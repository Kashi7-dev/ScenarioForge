import { SERIALIZATION_CONFIG } from "../constants";

// ==========================================
// WINDOWS RESERVED FILENAMES
// ==========================================

const RESERVED_FILENAME_PATTERN = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

// ==========================================
// SLUG GENERATOR
// ==========================================

export function createFilenameSlug(value: string): string {
  let slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");

  if (!slug) {
    slug = "scenarioforge-game";
  }

  if (RESERVED_FILENAME_PATTERN.test(slug)) {
    slug = `game-${slug}`;
  }

  return slug;
}

// ==========================================
// EXPORT FILENAME
// ==========================================

export function createExportFilename(gameTitle: string): string {
  const slug = createFilenameSlug(gameTitle);

  return slug + SERIALIZATION_CONFIG.FILE_EXTENSION;
}
