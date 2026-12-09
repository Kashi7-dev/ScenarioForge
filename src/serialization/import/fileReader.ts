import { SERIALIZATION_CONFIG } from "../constants";

import type { SerializationResult } from "../types";

// ==========================================
// FILE CONTENT
// ==========================================

export interface ImportFileContent {
  filename: string;
  sizeBytes: number;
  text: string;
}

// ==========================================
// READ IMPORT FILE
// ==========================================

export async function readImportFile(
  file: File,
): Promise<SerializationResult<ImportFileContent>> {
  if (file.size === 0) {
    return {
      success: false,
      issues: [
        {
          code: "EMPTY_FILE",
          message: "The selected file is empty.",
        },
      ],
    };
  }

  if (file.size > SERIALIZATION_CONFIG.MAX_FILE_SIZE) {
    return {
      success: false,
      issues: [
        {
          code: "FILE_TOO_LARGE",
          message: "The selected file exceeds the 10 MiB limit.",
        },
      ],
    };
  }

  try {
    const buffer = await file.arrayBuffer();

    const text = new TextDecoder("utf-8", {
      fatal: true,
    }).decode(buffer);

    return {
      success: true,
      data: {
        filename: file.name,
        sizeBytes: file.size,
        text,
      },
    };
  } catch (error) {
    return {
      success: false,
      issues: [
        {
          code: "FILE_READ_FAILED",
          message:
            error instanceof Error
              ? error.message
              : "Unable to read the selected file.",
        },
      ],
    };
  }
}
