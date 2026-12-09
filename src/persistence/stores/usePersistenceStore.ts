import { create } from "zustand";

import type {
  RecoveryIssue,
  RecoverySummary,
} from "../services/recovery/types";

export type HydrationStatus = "idle" | "loading" | "ready" | "error";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

interface PersistenceState {
  hydrationStatus: HydrationStatus;

  saveStatus: SaveStatus;

  lastSavedAt: string | null;

  hydrationError: string | null;

  saveError: string | null;

  hasPendingChanges: boolean;

  recoverySummary: RecoverySummary | null;

  recoveryIssues: RecoveryIssue[];

  recoveryAt: string | null;

  setHydrationStatus: (status: HydrationStatus, error?: string) => void;

  markPending: () => void;

  markSaving: () => void;

  markSaved: (hasPendingChanges?: boolean) => void;

  markSaveError: (message: string) => void;

  setRecoveryDiagnostics: (
    summary: RecoverySummary | null,
    issues: RecoveryIssue[],
    recoveredAt: string | null,
  ) => void;
}

export const usePersistenceStore = create<PersistenceState>((set) => ({
  hydrationStatus: "idle",

  saveStatus: "idle",

  lastSavedAt: null,

  hydrationError: null,

  saveError: null,

  hasPendingChanges: false,

  recoverySummary: null,

  recoveryIssues: [],

  recoveryAt: null,

  setHydrationStatus: (status, error) =>
    set({
      hydrationStatus: status,
      hydrationError: error ?? null,
    }),

  markPending: () =>
    set({
      saveStatus: "pending",
      hasPendingChanges: true,
      saveError: null,
    }),

  markSaving: () =>
    set({
      saveStatus: "saving",
      hasPendingChanges: true,
      saveError: null,
    }),

  markSaved: (hasPendingChanges = false) =>
    set({
      saveStatus: hasPendingChanges ? "pending" : "saved",
      lastSavedAt: new Date().toISOString(),
      hasPendingChanges,
      saveError: null,
    }),

  markSaveError: (message) =>
    set({
      saveStatus: "error",
      hasPendingChanges: true,
      saveError: message,
    }),

  setRecoveryDiagnostics: (summary, issues, recoveredAt) =>
    set({
      recoverySummary: summary,
      recoveryIssues: issues,
      recoveryAt: recoveredAt,
    }),
}));
