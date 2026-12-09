import { SERIALIZATION_CONFIG } from "../constants";

import type { SerializationResult } from "../types";

import type { GameExportArtifact } from "./types";

// ==========================================
// DOWNLOAD RESULT
// ==========================================

export interface DownloadResult {
  filename: string;
  sizeBytes: number;
  initiated: boolean;
}

// ==========================================
// BROWSER DOWNLOAD
// ==========================================

export function downloadGameExport(
  artifact: GameExportArtifact,
): SerializationResult<DownloadResult> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      success: false,

      issues: [
        {
          code: "DOWNLOAD_FAILED",

          message: "File download requires a browser environment.",
        },
      ],
    };
  }

  let objectUrl: string | null = null;

  let anchor: HTMLAnchorElement | null = null;

  try {
    // Create a JSON file in memory.

    const blob = new Blob([artifact.json], {
      type: SERIALIZATION_CONFIG.MIME_TYPE,
    });

    // Create a temporary Object URL.

    objectUrl = URL.createObjectURL(blob);

    // Create a temporary download link.

    anchor = document.createElement("a");

    anchor.href = objectUrl;

    anchor.download = artifact.filename;

    anchor.style.display = "none";

    document.body.appendChild(anchor);

    // Initiate browser download.

    anchor.click();

    return {
      success: true,

      data: {
        filename: artifact.filename,
        sizeBytes: blob.size,
        initiated: true,
      },
    };
  } catch (error) {
    return {
      success: false,

      issues: [
        {
          code: "DOWNLOAD_FAILED",

          message:
            error instanceof Error
              ? error.message
              : "Unable to initiate file download.",
        },
      ],
    };
  } finally {
    anchor?.remove();

    if (objectUrl) {
      const urlToRevoke = objectUrl;

      window.setTimeout(() => {
        URL.revokeObjectURL(urlToRevoke);
      }, 1000);
    }
  }
}
