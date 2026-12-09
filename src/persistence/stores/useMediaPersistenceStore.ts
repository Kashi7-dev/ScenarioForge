import { create } from "zustand";

export type MediaHydrationStatus = "idle" | "loading" | "ready" | "error";

export type MediaOperationStatus = "idle" | "saving" | "saved" | "error";

interface MediaPersistenceState {
  hydrationStatus: MediaHydrationStatus;

  operationStatus: MediaOperationStatus;

  pendingOperations: number;

  lastSavedAt: string | null;

  hydrationError: string | null;

  operationError: string | null;

  setHydrationStatus: (status: MediaHydrationStatus, error?: string) => void;

  beginOperation: () => void;

  completeOperation: () => void;

  failOperation: (message: string) => void;

  clearError: () => void;
}

export const useMediaPersistenceStore = create<MediaPersistenceState>(
  (set) => ({
    hydrationStatus: "idle",

    operationStatus: "idle",

    pendingOperations: 0,

    lastSavedAt: null,

    hydrationError: null,

    operationError: null,

    setHydrationStatus: (status, error) =>
      set({
        hydrationStatus: status,
        hydrationError: error ?? null,
      }),

    beginOperation: () =>
      set((state) => ({
        pendingOperations: state.pendingOperations + 1,

        operationStatus: "saving",

        operationError: null,
      })),

    completeOperation: () =>
      set((state) => {
        const pending = Math.max(0, state.pendingOperations - 1);

        return {
          pendingOperations: pending,

          operationStatus:
            pending > 0 ? "saving" : state.operationError ? "error" : "saved",

          lastSavedAt: new Date().toISOString(),
        };
      }),

    failOperation: (message) =>
      set((state) => ({
        pendingOperations: Math.max(0, state.pendingOperations - 1),

        operationStatus: "error",

        operationError: message,
      })),

    clearError: () =>
      set((state) => ({
        operationError: null,

        operationStatus: state.pendingOperations > 0 ? "saving" : "idle",
      })),
  }),
);
