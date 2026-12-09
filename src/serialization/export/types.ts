import type { GameDocument, SerializationIssue } from "../types";

import type { ValidationReport } from "../../validation";

// ==========================================
// EXPORT MODE
// ==========================================

export type ExportMode = "draft" | "validated";

export interface ExportOptions {
  mode?: ExportMode;
  prettyPrint?: boolean;
}

// ==========================================
// MEDIA PORTABILITY
// ==========================================

export type MediaPortabilityStatus =
  | "portable"
  | "environment-dependent"
  | "non-portable";

export interface MediaPortabilityItem {
  nodeId: string;
  nodeTitle: string;
  nodeType: "scene" | "ending";

  mediaType: "image" | "video";
  url: string;

  status: MediaPortabilityStatus;
  message: string;
}

export interface MediaPortabilityReport {
  items: MediaPortabilityItem[];

  totalReferences: number;
  portableCount: number;
  environmentDependentCount: number;
  nonPortableCount: number;

  canExport: boolean;
  isFullyPortable: boolean;
}

// ==========================================
// EXPORT RESULT
// ==========================================

export interface GameExportArtifact {
  document: GameDocument;

  filename: string;
  json: string;
  sizeBytes: number;

  mode: ExportMode;

  validationReport: ValidationReport;

  mediaReport: MediaPortabilityReport;

  warnings: string[];
}

export type GameExportResult =
  | {
      success: true;
      data: GameExportArtifact;
    }
  | {
      success: false;
      issues: SerializationIssue[];
    };
