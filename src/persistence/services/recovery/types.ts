import type { Game, GameMedia } from "../../../types/game";

export type RecoveryStatus = "unchanged" | "recovered" | "missing" | "invalid";

export type RecoveryIssueCode =
  | "MEDIA_NOT_FOUND"
  | "MEDIA_TYPE_MISMATCH"
  | "INVALID_MEDIA_URL"
  | "LEGACY_BLOB_REFERENCE"
  | "AMBIGUOUS_MEDIA_REFERENCE";

export interface MediaResolutionResult {
  status: RecoveryStatus;

  media: GameMedia;

  code?: RecoveryIssueCode;

  message?: string;
}

export interface RecoveryIssue {
  code: RecoveryIssueCode;

  gameId: string;

  nodeId: string;

  nodeType: "scene" | "ending";

  mediaId?: string;

  message: string;
}

export interface RecoverySummary {
  totalGames: number;

  changedGames: number;

  totalReferences: number;

  recovered: number;

  unchanged: number;

  missing: number;

  invalid: number;
}

export interface WorkspaceRecoveryResult {
  games: Game[];

  issues: RecoveryIssue[];

  summary: RecoverySummary;

  recoveredAt: string;
}
