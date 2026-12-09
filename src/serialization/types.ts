import type { z } from "zod";

import type {
  documentHeaderSchema,
  documentV1Schema,
  currentDocumentSchema,
} from "./schemas/documentSchema";

// ==========================================
// DOCUMENT TYPES
// ==========================================

export type DocumentHeader = z.infer<typeof documentHeaderSchema>;

export type GameDocumentV1 = z.infer<typeof documentV1Schema>;

export type GameDocument = z.infer<typeof currentDocumentSchema>;

// ==========================================
// SERIALIZATION ERRORS
// ==========================================

export type SerializationErrorCode =
  | "INVALID_JSON"
  | "INVALID_DOCUMENT"
  | "INVALID_SCHEMA"
  | "UNSUPPORTED_VERSION"
  | "FUTURE_VERSION"
  | "MIGRATION_FAILED"
  | "FILE_TOO_LARGE"
  | "FILE_READ_FAILED"
  | "NON_PORTABLE_MEDIA"
  | "VALIDATION_FAILED"
  | "VALIDATION_INCOMPLETE"
  | "EXPORT_FAILED"
  | "DOWNLOAD_FAILED"
  | "EMPTY_FILE"
  | "IMPORT_FAILED"
  | "GAME_ID_CONFLICT"
  | "IMPORT_COMMIT_FAILED";

export interface SerializationIssue {
  code: SerializationErrorCode;

  message: string;

  path?: string;
}

// ==========================================
// RESULT TYPE
// ==========================================

export type SerializationResult<T> =
  | {
      success: true;

      data: T;
    }
  | {
      success: false;

      issues: SerializationIssue[];
    };
