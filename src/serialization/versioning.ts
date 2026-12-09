import { CURRENT_SCHEMA_VERSION, SUPPORTED_SCHEMA_VERSIONS } from "./constants";

import { documentHeaderSchema } from "./schemas/documentSchema";

import type { DocumentHeader, SerializationResult } from "./types";

// ==========================================
// VERSION SUPPORT
// ==========================================

export function isSupportedVersion(version: number): boolean {
  return SUPPORTED_SCHEMA_VERSIONS.some(
    (supportedVersion) => supportedVersion === version,
  );
}

// ==========================================
// READ DOCUMENT HEADER
// ==========================================

export function readDocumentHeader(
  input: unknown,
): SerializationResult<DocumentHeader> {
  const result = documentHeaderSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,

      issues: result.error.issues.map((issue) => ({
        code: "INVALID_DOCUMENT",

        message: issue.message,

        path: issue.path.map(String).join("."),
      })),
    };
  }

  return {
    success: true,

    data: result.data,
  };
}

// ==========================================
// VALIDATE VERSION
// ==========================================

export function validateDocumentVersion(
  version: number,
): SerializationResult<number> {
  if (!Number.isInteger(version) || version < 1) {
    return {
      success: false,

      issues: [
        {
          code: "UNSUPPORTED_VERSION",

          message: "Schema version must be a positive integer.",

          path: "schemaVersion",
        },
      ],
    };
  }

  if (version > CURRENT_SCHEMA_VERSION) {
    return {
      success: false,

      issues: [
        {
          code: "FUTURE_VERSION",

          message: `Schema version ${version} is newer than the supported version ${CURRENT_SCHEMA_VERSION}.`,

          path: "schemaVersion",
        },
      ],
    };
  }

  if (!isSupportedVersion(version)) {
    return {
      success: false,

      issues: [
        {
          code: "UNSUPPORTED_VERSION",

          message: `Schema version ${version} is not supported.`,

          path: "schemaVersion",
        },
      ],
    };
  }

  return {
    success: true,

    data: version,
  };
}
