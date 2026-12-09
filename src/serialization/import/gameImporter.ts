import { validateGameDetailed } from "../../validation";

import { SERIALIZATION_CONFIG } from "../constants";

import { migrateDocument } from "../migrations";

import { analyzeMediaPortability } from "../export/mediaPortability";

import { readImportFile } from "./fileReader";

import { parseImportJson } from "./jsonParser";

import type { GameImportResult, ImportOptions } from "./types";

// ==========================================
// PREPARE IMPORT FROM JSON TEXT
// ==========================================

export function prepareGameImport(
  jsonText: string,
  filename = "imported-game.json",
  options: ImportOptions = {},
): GameImportResult {
  const mode = options.mode ?? "draft";

  try {
    // STEP 1: Check size.

    const sizeBytes = new TextEncoder().encode(jsonText).byteLength;

    if (sizeBytes > SERIALIZATION_CONFIG.MAX_FILE_SIZE) {
      return {
        success: false,
        issues: [
          {
            code: "FILE_TOO_LARGE",
            message: "JSON exceeds the maximum import size.",
          },
        ],
      };
    }

    // STEP 2: Parse JSON.

    const jsonResult = parseImportJson(jsonText);

    if (!jsonResult.success) {
      return jsonResult;
    }

    // STEP 3: Version detection,
    // migration and schema validation.

    const documentResult = migrateDocument(jsonResult.data);

    if (!documentResult.success) {
      return documentResult;
    }

    const document = documentResult.data;
    const game = document.game;

    // STEP 4: Semantic validation.

    const validationResult = validateGameDetailed(game);

    const validationReport = validationResult.report;

    if (mode === "validated") {
      if (!validationResult.isComplete) {
        return {
          success: false,
          issues: [
            {
              code: "VALIDATION_INCOMPLETE",
              message: "Required validation checks were not completed.",
            },
          ],
        };
      }

      if (!validationReport.isValid || !validationReport.canPublish) {
        return {
          success: false,
          issues: [
            {
              code: "VALIDATION_FAILED",
              message: "The imported game contains blocking validation errors.",
            },
          ],
        };
      }
    }

    // STEP 5: Media portability.

    const mediaReport = analyzeMediaPortability(game);

    if (!mediaReport.canExport) {
      return {
        success: false,
        issues: mediaReport.items
          .filter((item) => item.status === "non-portable")
          .map((item) => ({
            code: "NON_PORTABLE_MEDIA",
            message: `${item.nodeTitle}: ${item.message}`,
            path: `${item.nodeType}:${item.nodeId}.media.url`,
          })),
      };
    }

    // STEP 6: Generate warnings.

    const warnings: string[] = [];

    if (!validationReport.isValid) {
      warnings.push("The imported draft contains validation errors.");
    }

    if (!validationResult.isComplete) {
      warnings.push("Some validation checks were not completed.");
    }

    if (validationReport.summary.warnings > 0) {
      warnings.push(
        `Game validation reported ${validationReport.summary.warnings} warning(s).`,
      );
    }

    if (mediaReport.environmentDependentCount > 0) {
      warnings.push(
        `${mediaReport.environmentDependentCount} media reference(s) require public assets in this environment.`,
      );
    }

    if (mediaReport.portableCount > 0) {
      warnings.push("Remote media availability has not been verified.");
    }

    // STEP 7: Return import preview.

    return {
      success: true,
      data: {
        document,
        filename,
        sizeBytes,
        mode,

        validationReport,

        validationComplete: validationResult.isComplete,

        mediaReport,
        warnings,
      },
    };
  } catch (error) {
    return {
      success: false,
      issues: [
        {
          code: "IMPORT_FAILED",
          message:
            error instanceof Error
              ? error.message
              : "An unexpected import error occurred.",
        },
      ],
    };
  }
}

// ==========================================
// PREPARE IMPORT FROM FILE
// ==========================================

export async function importGameFile(
  file: File,
  options: ImportOptions = {},
): Promise<GameImportResult> {
  const fileResult = await readImportFile(file);

  if (!fileResult.success) {
    return fileResult;
  }

  const result = prepareGameImport(
    fileResult.data.text,
    fileResult.data.filename,
    options,
  );

  if (!result.success) {
    return result;
  }

  return {
    success: true,
    data: {
      ...result.data,
      sizeBytes: fileResult.data.sizeBytes,
    },
  };
}
