import { create } from "zustand";

import {
  createRuntimeDebugSnapshot,
  generateDebugEvents,
  hasRuntimeChanged,
  MAX_DEBUG_EVENTS,
} from "./debugService";

import type { RuntimeDebugData, RuntimeStateInput } from "./types";

interface RuntimeDebugStore {
  data: RuntimeDebugData | null;

  recordState: (attemptKey: string, state: RuntimeStateInput) => void;

  clearEvents: (attemptKey: string) => void;

  reset: (attemptKey?: string) => void;
}

export const useRuntimeDebugStore = create<RuntimeDebugStore>((set) => ({
  data: null,

  // ======================================
  // RECORD RUNTIME STATE
  // ======================================

  recordState: (attemptKey, state) => {
    const snapshot = createRuntimeDebugSnapshot(state);

    set((current) => {
      const previousData =
        current.data?.attemptKey === attemptKey ? current.data : null;

      const previousSnapshot = previousData?.snapshot ?? null;

      if (previousSnapshot && !hasRuntimeChanged(previousSnapshot, snapshot)) {
        return current;
      }

      const newEvents = generateDebugEvents(previousSnapshot, snapshot);

      const events = [...(previousData?.events ?? []), ...newEvents].slice(
        -MAX_DEBUG_EVENTS,
      );

      return {
        data: {
          attemptKey,

          snapshot,

          events,
        },
      };
    });
  },

  // ======================================
  // CLEAR EVENT LOG
  // ======================================

  clearEvents: (attemptKey) => {
    set((current) => {
      if (current.data?.attemptKey !== attemptKey) {
        return current;
      }

      return {
        data: {
          ...current.data,

          events: [],
        },
      };
    });
  },

  // ======================================
  // RESET DEBUGGER
  // ======================================

  reset: (attemptKey) => {
    set((current) => {
      if (attemptKey && current.data?.attemptKey !== attemptKey) {
        return current;
      }

      return {
        data: null,
      };
    });
  },
}));
