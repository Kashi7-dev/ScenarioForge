import { CURRENT_SCHEMA_VERSION } from "./constants";

import { currentDocumentSchema } from "./schemas/documentSchema";

import { readDocumentHeader, validateDocumentVersion } from "./versioning";

import type { GameDocument, SerializationResult } from "./types";

// ==========================================
// MIGRATE DOCUMENT TO CURRENT VERSION
// ==========================================

export function migrateDocument(
  input: unknown,
): SerializationResult<GameDocument> {
  // Step 1: Read document header.

  const headerResult = readDocumentHeader(input);

  if (!headerResult.success) {
    return headerResult;
  }

  const version = headerResult.data.schemaVersion;

  // Step 2: Validate schema version.

  const versionResult = validateDocumentVersion(version);

  if (!versionResult.success) {
    return versionResult;
  }

  // Step 3: Handle future migration paths.

  if (version !== CURRENT_SCHEMA_VERSION) {
    return {
      success: false,

      issues: [
        {
          code: "MIGRATION_FAILED",

          message: `No migration path is available from version ${version} to version ${CURRENT_SCHEMA_VERSION}.`,

          path: "schemaVersion",
        },
      ],
    };
  }

  // Step 4: Validate current schema.

  const schemaResult = currentDocumentSchema.safeParse(input);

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

  // Step 5: Return validated document.

  return {
    success: true,

    data: schemaResult.data,
  };
}
