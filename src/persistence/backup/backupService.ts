import JSZip from "jszip";

import { gameRepository } from "../repositories/gameRepository";

import { mediaRepository } from "../repositories/mediaRepository";

import { createBackupManifest } from "./backupManifest";

import { BACKUP_FORMAT, BACKUP_VERSION } from "./types";

// ==========================================
// BACKUP FILE NAME
// ==========================================

function createBackupFileName(): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  return `scenarioforge-backup-${timestamp}.zip`;
}

// ==========================================
// CREATE BACKUP ZIP
// ==========================================

export async function createBackup(): Promise<Blob> {
  const [games, media] = await Promise.all([
    gameRepository.getAllRecords(),
    mediaRepository.getAll(),
  ]);

  // Local media must contain its original Blob.
  for (const record of media) {
    if (record.asset.source === "local") {
      if (!(record.blob instanceof Blob) || record.blob.size === 0) {
        throw new Error(
          `Cannot backup local media "${record.id}": Blob is missing or empty.`,
        );
      }
    }
  }

  const manifest = createBackupManifest(games, media);

  const zip = new JSZip();

  // Add manifest.
  zip.file("manifest.json", JSON.stringify(manifest, null, 2));

  // Add local media binaries.
  for (const record of media) {
    if (record.asset.source !== "local") {
      continue;
    }

    if (!record.blob) {
      throw new Error(`Missing Blob for media: ${record.id}`);
    }

    const blobPath = `media/${encodeURIComponent(record.id)}.blob`;

    zip.file(blobPath, record.blob);
  }

  // Generate ZIP archive.
  return zip.generateAsync({
    type: "blob",
    mimeType: "application/zip",
    compression: "DEFLATE",
    compressionOptions: {
      level: 6,
    },
  });
}

// ==========================================
// DOWNLOAD BACKUP
// ==========================================

export async function downloadBackup(): Promise<void> {
  const backupBlob = await createBackup();

  const objectUrl = URL.createObjectURL(backupBlob);

  const anchor = document.createElement("a");

  anchor.href = objectUrl;

  anchor.download = createBackupFileName();

  document.body.appendChild(anchor);

  try {
    anchor.click();
  } finally {
    anchor.remove();

    URL.revokeObjectURL(objectUrl);
  }
}

// ==========================================
// BACKUP METADATA
// ==========================================

export const backupInformation = {
  format: BACKUP_FORMAT,

  version: BACKUP_VERSION,

  extension: ".zip",

  manifestFile: "manifest.json",
};
