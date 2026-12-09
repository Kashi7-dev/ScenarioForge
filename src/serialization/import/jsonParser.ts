import type { SerializationResult } from "../types";

// ==========================================
// SAFE JSON PARSING
// ==========================================

export function parseImportJson(text: string): SerializationResult<unknown> {
  const normalizedText = text.replace(/^\uFEFF/, "").trim();

  if (!normalizedText) {
    return {
      success: false,
      issues: [
        {
          code: "EMPTY_FILE",
          message: "The JSON document contains no data.",
        },
      ],
    };
  }

  try {
    const data: unknown = JSON.parse(normalizedText);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return {
      success: false,
      issues: [
        {
          code: "INVALID_JSON",
          message:
            error instanceof Error ? error.message : "Invalid JSON syntax.",
        },
      ],
    };
  }
}
