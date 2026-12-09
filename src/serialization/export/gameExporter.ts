import type { Game } from "../../types/game";

import { validateGameDetailed } from "../../validation";

import { SERIALIZATION_CONFIG } from "../constants";

import { gameSchema } from "../schemas/gameSchema";

import { createDocument } from "../schemas/documentSchema";

import { analyzeMediaPortability } from "./mediaPortability";

import { createExportFilename } from "./filenameUtils";

import type { ExportOptions, GameExportResult } from "./types";

// ==========================================
// GAME EXPORT SERVICE
// ==========================================

export function exportGame(
  game: Game,
  options: ExportOptions = {},
): GameExportResult {
  const mode = options.mode ?? "draft";

  const prettyPrint = options.prettyPrint ?? true;

  try {
    // ====================================
    // STEP 1: SCHEMA VALIDATION
    // ====================================

    const schemaResult = gameSchema.safeParse(game);

    if (!schemaResult.success) {
      return {
        success: false,

        issues: schemaResult.error.issues.map((issue) => ({
          code: "INVALID_SCHEMA",

          message: issue.message,

          path: issue.path.map(String).join("."),
        })),
      };
    }

    const validatedGame = schemaResult.data;

    // ====================================
    // STEP 2: SEMANTIC VALIDATION
    // ====================================

    const validationResult = validateGameDetailed(validatedGame);

    const validationReport = validationResult.report;

    if (mode === "validated") {
      if (!validationResult.isComplete) {
        return {
          success: false,

          issues: [
            {
              code: "VALIDATION_INCOMPLETE",

              message: "All required validation checks must be completed.",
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

              message:
                "Resolve blocking game validation issues before validated export.",
            },
          ],
        };
      }
    }

    // ====================================
    // STEP 3: MEDIA PORTABILITY
    // ====================================

    const mediaReport = analyzeMediaPortability(validatedGame);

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

    // ====================================
    // STEP 4: CREATE DOCUMENT
    // ====================================

    const document = createDocument(validatedGame);

    // ====================================
    // STEP 5: SERIALIZE JSON
    // ====================================

    const json = JSON.stringify(
      document,
      null,
      prettyPrint ? SERIALIZATION_CONFIG.JSON_INDENT : 0,
    );

    const sizeBytes = new TextEncoder().encode(json).byteLength;

    // ====================================
    // STEP 6: FILE SIZE VALIDATION
    // ====================================

    if (sizeBytes > SERIALIZATION_CONFIG.MAX_FILE_SIZE) {
      return {
        success: false,

        issues: [
          {
            code: "FILE_TOO_LARGE",

            message: "Exported JSON exceeds the maximum supported file size.",
          },
        ],
      };
    }

    // ====================================
    // STEP 7: GENERATE WARNINGS
    // ====================================

    const warnings: string[] = [];

    if (!validationReport.isValid) {
      warnings.push("This draft contains game validation errors.");
    }

    if (!validationResult.isComplete) {
      warnings.push("Some validation checks were not completed.");
    }

    if (validationReport.isValid && !validationReport.canPublish) {
      warnings.push("This game is not ready for publishing.");
    }

    if (validationReport.summary.warnings > 0) {
      warnings.push(
        `Game validation reported ${validationReport.summary.warnings} warning(s).`,
      );
    }

    if (mediaReport.environmentDependentCount > 0) {
      warnings.push(
        `${mediaReport.environmentDependentCount} media reference(s) depend on public assets in the destination environment.`,
      );
    }

    if (mediaReport.portableCount > 0) {
      warnings.push("Remote media availability has not been verified.");
    }

    // ====================================
    // STEP 8: RETURN EXPORT ARTIFACT
    // ====================================

    return {
      success: true,

      data: {
        document,

        filename: createExportFilename(validatedGame.title),

        json,
        sizeBytes,
        mode,

        validationReport,
        mediaReport,
        warnings,
      },
    };
  } catch (error) {
    return {
      success: false,

      issues: [
        {
          code: "EXPORT_FAILED",

          message:
            error instanceof Error
              ? error.message
              : "An unexpected export error occurred.",
        },
      ],
    };
  }
}
