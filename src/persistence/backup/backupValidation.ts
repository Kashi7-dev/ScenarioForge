import JSZip from "jszip";

import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  type BackupManifest,
  type BackupPreview,
  type BackupValidationResult,
} from "./types";
// ==========================================
// BACKUP SECURITY LIMITS
// ==========================================

export const BACKUP_LIMITS = {
  MAX_ARCHIVE_SIZE: 512 * 1024 * 1024, // 512 MB

  MAX_MANIFEST_SIZE: 10 * 1024 * 1024, // 10 MB

  MAX_SINGLE_MEDIA_SIZE: 250 * 1024 * 1024, // 250 MB

  MAX_TOTAL_MEDIA_SIZE: 750 * 1024 * 1024, // 750 MB

  MAX_ARCHIVE_ENTRIES: 10000,

  MAX_GAMES: 5000,

  MAX_MEDIA: 10000,
} as const;
// ==========================================
// ZIP PATH VALIDATION
// ==========================================

function isUnsafeArchivePath(path: string, isDirectory = false): boolean {
  if (!path || path.includes("\0")) {
    return true;
  }

  if (path.startsWith("/") || path.startsWith("\\") || path.includes("\\")) {
    return true;
  }

  const normalizedPath = isDirectory ? path.replace(/\/$/, "") : path;

  if (!normalizedPath) {
    return true;
  }

  const segments = normalizedPath.split("/");

  return segments.some(
    (segment) => !segment || segment === "." || segment === "..",
  );
}

// ==========================================
// ZIP ARCHIVE STRUCTURE VALIDATION
// ==========================================

function validateArchiveStructure(
  zip: JSZip,
  manifest: BackupManifest,
): string[] {
  const errors: string[] = [];

  const expectedFiles = new Set<string>(["manifest.json"]);

  for (const entry of manifest.media) {
    if (entry.record.asset.source === "local" && entry.blobPath) {
      expectedFiles.add(entry.blobPath);
    }
  }

  const archiveEntries = Object.entries(zip.files);

  if (archiveEntries.length > BACKUP_LIMITS.MAX_ARCHIVE_ENTRIES) {
    errors.push("Archive contains too many entries.");
    return errors;
  }

  for (const [path, entry] of archiveEntries) {
    if (isUnsafeArchivePath(path, entry.dir)) {
      errors.push(`Unsafe archive path: ${path}`);
      continue;
    }

    // Only allow the optional media directory.
    if (entry.dir) {
      if (path !== "media/") {
        errors.push(`Unexpected archive directory: ${path}`);
      }

      continue;
    }

    if (!expectedFiles.has(path)) {
      errors.push(`Unexpected archive file: ${path}`);
    }
  }

  for (const expectedPath of expectedFiles) {
    if (!zip.file(expectedPath)) {
      errors.push(`Expected archive file is missing: ${expectedPath}`);
    }
  }

  return errors;
}
// ==========================================
// EMPTY PREVIEW
// ==========================================

function createEmptyPreview(error: string): BackupPreview {
  return {
    valid: false,
    gameCount: 0,
    mediaCount: 0,
    localMediaCount: 0,
    remoteMediaCount: 0,
    publicMediaCount: 0,
    totalMediaBytes: 0,
    errors: [error],
    warnings: [],
  };
}

// ==========================================
// MANIFEST VALIDATION
// ==========================================

export function validateBackupManifest(value: unknown): BackupPreview {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return createEmptyPreview("Invalid backup manifest.");
  }

  const manifest = value as BackupManifest;

  // ========================================
  // FORMAT VALIDATION
  // ========================================

  if (manifest.format !== BACKUP_FORMAT) {
    errors.push("Unsupported backup format.");
  }

  if (manifest.version !== BACKUP_VERSION) {
    errors.push("Unsupported backup version.");
  }

  if (manifest.application !== "ScenarioForge") {
    errors.push("Invalid application identifier.");
  }

  if (
    typeof manifest.createdAt !== "string" ||
    Number.isNaN(Date.parse(manifest.createdAt))
  ) {
    errors.push("Invalid backup creation date.");
  }

  // ========================================
  // CONTENTS VALIDATION
  // ========================================

  const contents = manifest.contents;

  if (!contents || typeof contents !== "object" || Array.isArray(contents)) {
    errors.push("Missing or invalid backup contents metadata.");
  } else {
    const countFields = [
      "games",
      "media",
      "localMedia",
      "remoteMedia",
      "publicMedia",
    ] as const;

    for (const field of countFields) {
      const count = contents[field];

      if (!Number.isSafeInteger(count) || count < 0) {
        errors.push(`Invalid contents count: ${field}.`);
      }
    }

    if (
      Number.isSafeInteger(contents.games) &&
      contents.games > BACKUP_LIMITS.MAX_GAMES
    ) {
      errors.push("Backup contains too many Games.");
    }

    if (
      Number.isSafeInteger(contents.media) &&
      contents.media > BACKUP_LIMITS.MAX_MEDIA
    ) {
      errors.push("Backup contains too many Media assets.");
    }
  }

  // ========================================
  // COLLECTION VALIDATION
  // ========================================

  const games = Array.isArray(manifest.games) ? manifest.games : [];

  const media = Array.isArray(manifest.media) ? manifest.media : [];

  if (!Array.isArray(manifest.games)) {
    errors.push("Games collection is invalid.");
  }

  if (!Array.isArray(manifest.media)) {
    errors.push("Media collection is invalid.");
  }

  if (games.length > BACKUP_LIMITS.MAX_GAMES) {
    errors.push("Games collection exceeds the maximum allowed count.");
  }

  if (media.length > BACKUP_LIMITS.MAX_MEDIA) {
    errors.push("Media collection exceeds the maximum allowed count.");
  }

  // ========================================
  // GAME VALIDATION
  // ========================================

  const gameIds = new Set<string>();

  for (const item of games) {
    if (
      !item ||
      typeof item.id !== "string" ||
      !item.id.trim() ||
      !item.game ||
      typeof item.game !== "object" ||
      item.game.id !== item.id
    ) {
      errors.push("Invalid game record.");
      continue;
    }

    if (gameIds.has(item.id)) {
      errors.push(`Duplicate Game ID: ${item.id}`);
      continue;
    }

    gameIds.add(item.id);
  }

  // ========================================
  // MEDIA VALIDATION
  // ========================================

  const mediaIds = new Set<string>();

  let localMediaCount = 0;
  let remoteMediaCount = 0;
  let publicMediaCount = 0;

  for (const item of media) {
    if (
      !item ||
      typeof item.id !== "string" ||
      !item.id.trim() ||
      !item.record ||
      typeof item.record !== "object" ||
      item.record.id !== item.id ||
      !item.record.asset ||
      item.record.asset.id !== item.id
    ) {
      errors.push("Invalid media record.");
      continue;
    }

    if (mediaIds.has(item.id)) {
      errors.push(`Duplicate Media ID: ${item.id}`);
      continue;
    }

    mediaIds.add(item.id);

    const asset = item.record.asset;

    if (typeof asset.name !== "string" || !asset.name.trim()) {
      errors.push(`Invalid media name: ${item.id}`);
    }

    if (asset.mimeType !== undefined && typeof asset.mimeType !== "string") {
      errors.push(`Invalid media MIME metadata: ${item.id}`);
    }

    switch (asset.source) {
      case "local": {
        localMediaCount++;

        if (asset.url !== undefined) {
          errors.push(
            `Local media must not contain a persistent URL: ${item.id}`,
          );
        }

        const expectedPath = `media/${encodeURIComponent(item.id)}.blob`;

        if (item.blobPath !== expectedPath) {
          errors.push(`Invalid local media Blob path: ${item.id}`);
        }

        break;
      }

      case "remote":
      case "public": {
        if (
          typeof asset.url !== "string" ||
          !asset.url.trim() ||
          asset.url.toLowerCase().startsWith("blob:")
        ) {
          errors.push(`Invalid persistent media URL: ${item.id}`);
        }

        if (asset.source === "remote") {
          remoteMediaCount++;
        } else {
          publicMediaCount++;
        }

        if (item.blobPath !== undefined) {
          errors.push(`Unexpected Blob path for non-local media: ${item.id}`);
        }

        break;
      }

      default:
        errors.push(`Invalid media source: ${item.id}`);
    }
  }

  // ========================================
  // COUNT CONSISTENCY
  // ========================================

  if (contents && typeof contents === "object" && !Array.isArray(contents)) {
    if (games.length !== contents.games) {
      errors.push("Game count does not match manifest.");
    }

    if (media.length !== contents.media) {
      errors.push("Media count does not match manifest.");
    }

    if (localMediaCount !== contents.localMedia) {
      errors.push("Local media count does not match manifest.");
    }

    if (remoteMediaCount !== contents.remoteMedia) {
      errors.push("Remote media count does not match manifest.");
    }

    if (publicMediaCount !== contents.publicMedia) {
      errors.push("Public media count does not match manifest.");
    }
  }

  return {
    valid: errors.length === 0,
    createdAt: manifest.createdAt,
    gameCount: games.length,
    mediaCount: media.length,
    localMediaCount,
    remoteMediaCount,
    publicMediaCount,
    totalMediaBytes: 0,
    errors,
    warnings,
  };
}

export function validateBackupRestorePayload(
  manifest: BackupManifest,
  mediaBlobs: Map<string, Blob>,
): string[] {
  const preview = validateBackupManifest(manifest);

  const errors = [...preview.errors];

  if (!preview.valid) {
    return errors;
  }

  const expectedLocalIds = new Set<string>();

  let totalBytes = 0;

  for (const entry of manifest.media) {
    if (entry.record.asset.source !== "local") {
      continue;
    }

    expectedLocalIds.add(entry.id);

    const blob = mediaBlobs.get(entry.id);

    if (!(blob instanceof Blob) || blob.size === 0) {
      errors.push(`Missing or invalid Blob: ${entry.id}`);
      continue;
    }

    if (blob.size > BACKUP_LIMITS.MAX_SINGLE_MEDIA_SIZE) {
      errors.push(`Media exceeds size limit: ${entry.id}`);
      continue;
    }

    if (totalBytes + blob.size > BACKUP_LIMITS.MAX_TOTAL_MEDIA_SIZE) {
      errors.push("Total media size exceeds backup limit.");
      continue;
    }

    const expectedMime = entry.record.asset.mimeType
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    const actualMime = blob.type.split(";")[0].trim().toLowerCase();

    if (expectedMime && actualMime && expectedMime !== actualMime) {
      errors.push(`Media MIME type mismatch: ${entry.id}`);
      continue;
    }

    totalBytes += blob.size;
  }

  // Reject unexpected Blob entries.
  for (const id of mediaBlobs.keys()) {
    if (!expectedLocalIds.has(id)) {
      errors.push(`Unexpected media Blob: ${id}`);
    }
  }

  if (mediaBlobs.size !== expectedLocalIds.size) {
    errors.push("Media Blob count does not match the manifest.");
  }

  return errors;
}

// ==========================================
// ZIP BACKUP VALIDATION
// ==========================================

export async function validateBackupFile(
  file: File,
): Promise<BackupValidationResult> {
  try {
    if (!file.name.toLowerCase().endsWith(".zip")) {
      return {
        preview: createEmptyPreview("Please select a ZIP backup file."),
      };
    }

    if (file.size === 0) {
      return {
        preview: createEmptyPreview("Backup file is empty."),
      };
    }
    if (file.size > BACKUP_LIMITS.MAX_ARCHIVE_SIZE) {
      return {
        preview: createEmptyPreview(
          "Backup file exceeds the maximum allowed size.",
        ),
      };
    }

    const zip = await JSZip.loadAsync(file, {
      checkCRC32: true,
    });

    const manifestFile = zip.file("manifest.json");

    if (!manifestFile) {
      return {
        preview: createEmptyPreview("manifest.json is missing."),
      };
    }

    const manifestText = await manifestFile.async("text");
    if (new Blob([manifestText]).size > BACKUP_LIMITS.MAX_MANIFEST_SIZE) {
      return {
        preview: createEmptyPreview(
          "Backup manifest exceeds the maximum allowed size.",
        ),
      };
    }
    const parsed: unknown = JSON.parse(manifestText);

    const preview = validateBackupManifest(parsed);

    if (!preview.valid) {
      return { preview };
    }

    const manifest = parsed as BackupManifest;
    // Validate archive structure before extracting media.
    const structureErrors = validateArchiveStructure(zip, manifest);

    if (structureErrors.length > 0) {
      return {
        preview: {
          ...preview,
          valid: false,
          errors: [...preview.errors, ...structureErrors],
        },
      };
    }
    const mediaBlobs = new Map<string, Blob>();

    let totalMediaBytes = 0;

    // ======================================
    // VALIDATE LOCAL MEDIA BLOBS
    // ======================================

    for (const entry of manifest.media) {
      if (entry.record.asset.source !== "local") {
        continue;
      }

      if (!entry.blobPath) {
        preview.errors.push(`Missing Blob path: ${entry.id}`);

        continue;
      }

      const expectedPath = `media/${encodeURIComponent(entry.id)}.blob`;

      if (entry.blobPath !== expectedPath) {
        preview.errors.push(`Invalid Blob path: ${entry.id}`);

        continue;
      }

      const blobFile = zip.file(entry.blobPath);

      if (!blobFile) {
        preview.errors.push(`Missing media file: ${entry.id}`);

        continue;
      }

      const blob = await blobFile.async("blob");

      // Validate individual media size.
      if (blob.size === 0) {
        preview.errors.push(`Empty media file: ${entry.id}`);
        continue;
      }

      if (blob.size > BACKUP_LIMITS.MAX_SINGLE_MEDIA_SIZE) {
        preview.errors.push(`Media exceeds size limit: ${entry.id}`);
        continue;
      }

      // Validate cumulative media size.
      if (totalMediaBytes + blob.size > BACKUP_LIMITS.MAX_TOTAL_MEDIA_SIZE) {
        preview.errors.push("Total media size exceeds backup limit.");
        continue;
      }

      // Validate MIME metadata when both values are available.
      const expectedMimeType = entry.record.asset.mimeType;

      const actualMimeType = blob.type.split(";")[0].trim().toLowerCase();

      if (
        expectedMimeType &&
        actualMimeType &&
        expectedMimeType.toLowerCase() !== actualMimeType
      ) {
        preview.errors.push(`Media MIME type mismatch: ${entry.id}`);
        continue;
      }

      mediaBlobs.set(entry.id, blob);

      totalMediaBytes += blob.size;
    }

    // ======================================
    // CHECK ALL EXPECTED BLOBS
    // ======================================

    // ========================================
    // FINAL MEDIA INTEGRITY CHECK
    // ========================================
    if (mediaBlobs.size !== manifest.contents.localMedia) {
      preview.errors.push(
        "Validated media count does not match manifest metadata.",
      );
    }

    if (mediaBlobs.size !== preview.localMediaCount) {
      preview.errors.push(
        "One or more local media files could not be validated.",
      );
    }

    preview.totalMediaBytes = totalMediaBytes;

    preview.valid = preview.errors.length === 0;

    return {
      preview,

      ...(preview.valid
        ? {
            manifest,
            mediaBlobs,
          }
        : {}),
    };
  } catch (error) {
    return {
      preview: createEmptyPreview(
        error instanceof Error ? error.message : "Unable to read backup file.",
      ),
    };
  }
}
