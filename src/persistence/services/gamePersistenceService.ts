import type { Game } from "../../types/game";

import { demoGame } from "../../data/demoGame";

import { useGameStore } from "../../admin/stores/useGameStore";

import { getDatabase, initializeDatabase } from "../database";

import { OBJECT_STORES } from "../constants";

import { gameRepository } from "../repositories/gameRepository";

import { usePersistenceStore } from "../stores/usePersistenceStore";
import { useMediaStore } from "../../admin/stores/useMediaStore";

import { recoverWorkspaceMedia } from "./recovery";
const SAVE_DELAY = 500;

const INITIALIZED_KEY = "game-workspace-initialized";

class GamePersistenceService {
  private initializationPromise: Promise<void> | null = null;

  private initialized = false;

  private unsubscribe: (() => void) | null = null;

  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  private pendingSnapshot: Game[] | null = null;

  private activeWrite: Promise<void> | null = null;
  private autoSavePaused = false;

  // ========================================
  // INITIALIZATION
  // ========================================

  initialize(): Promise<void> {
    if (this.initialized) {
      return Promise.resolve();
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.hydrate().finally(() => {
      this.initializationPromise = null;
    });

    return this.initializationPromise;
  }

  // ========================================
  // HYDRATION
  // ========================================

  private async hydrate(): Promise<void> {
    const status = usePersistenceStore.getState();

    status.setHydrationStatus("loading");

    try {
      // ========================================
      // STEP 1: INITIALIZE DATABASE
      // ========================================

      await initializeDatabase();

      // ========================================
      // STEP 2: HYDRATE MEDIA ASSETS
      // ========================================

      await useMediaStore.getState().hydrateMedia();

      const assets = useMediaStore.getState().assets;

      // ========================================
      // STEP 3: LOAD OR SEED GAMES
      // ========================================

      const games = await this.loadOrSeedGames();

      // ========================================
      // STEP 4: RECOVER MEDIA REFERENCES
      // ========================================

      const recovery = recoverWorkspaceMedia(games, assets);
      status.setRecoveryDiagnostics(
        recovery.summary,
        recovery.issues,
        recovery.recoveredAt,
      );
      // ========================================
      // STEP 5: PERSIST RECOVERED GAMES
      // ========================================

      if (recovery.summary.changedGames > 0) {
        await gameRepository.replaceAll(recovery.games);
      }

      // Report unresolved references without
      // silently discarding recovery information.

      if (recovery.issues.length > 0) {
        console.warn(
          "[Persistence] Workspace recovery completed with issues.",
          {
            summary: recovery.summary,
            issues: recovery.issues,
          },
        );
      }

      // ========================================
      // STEP 6: RESTORE GAME STORE
      // ========================================

      useGameStore.setState({
        games: recovery.games,
      });

      // ========================================
      // STEP 7: ENABLE AUTO-SAVE
      // ========================================

      this.startSubscription();

      this.initialized = true;

      // ========================================
      // STEP 8: MARK WORKSPACE READY
      // ========================================

      status.setHydrationStatus("ready");
    } catch (error) {
      this.unsubscribe?.();

      this.unsubscribe = null;

      this.initialized = false;

      status.setHydrationStatus("error", this.getErrorMessage(error));

      throw error;
    }
  }
  // ========================================
  // LOAD OR SEED DATABASE
  // ========================================

  private async loadOrSeedGames(): Promise<Game[]> {
    const db = await getDatabase();

    const tx = db.transaction(
      [OBJECT_STORES.GAMES, OBJECT_STORES.SETTINGS],
      "readwrite",
    );

    const gameStore = tx.objectStore(OBJECT_STORES.GAMES);

    const settingsStore = tx.objectStore(OBJECT_STORES.SETTINGS);

    try {
      const [records, marker] = await Promise.all([
        gameStore.getAll(),

        settingsStore.get(INITIALIZED_KEY),
      ]);

      const games = records.map((record) => record.game);

      if (marker?.value !== true) {
        const now = new Date().toISOString();

        // Seed only on first initialization
        // when the database contains no games.
        if (games.length === 0) {
          const initialGame = structuredClone(demoGame);

          await gameStore.put({
            id: initialGame.id,

            game: initialGame,

            createdAt: now,

            updatedAt: now,
          });

          games.push(initialGame);
        }

        await settingsStore.put({
          key: INITIALIZED_KEY,

          value: true,

          updatedAt: now,
        });
      }

      await tx.done;

      return games;
    } catch (error) {
      try {
        tx.abort();
      } catch {
        // Transaction may already be closed.
      }

      await tx.done.catch(() => undefined);

      throw error;
    }
  }

  // ========================================
  // ZUSTAND SUBSCRIPTION
  // ========================================

  private startSubscription(): void {
    if (this.unsubscribe) {
      return;
    }

    this.unsubscribe = useGameStore.subscribe((state, previousState) => {
      if (state.games === previousState.games) {
        return;
      }
      if (this.autoSavePaused) {
        return;
      }

      this.scheduleSave(state.games);
    });
  }

  // ========================================
  // SCHEDULE SAVE
  // ========================================

  private scheduleSave(games: readonly Game[]): void {
    this.clearTimer();

    try {
      this.pendingSnapshot = structuredClone([...games]);
    } catch (error) {
      usePersistenceStore.getState().markSaveError(this.getErrorMessage(error));

      return;
    }

    usePersistenceStore.getState().markPending();

    this.saveTimer = setTimeout(
      () => {
        this.saveTimer = null;

        void this.flush().catch(() => undefined);
      },

      SAVE_DELAY,
    );
  }

  // ========================================
  // WRITE QUEUE
  // ========================================

  private async drainQueue(): Promise<void> {
    const status = usePersistenceStore.getState();

    while (this.pendingSnapshot !== null) {
      const snapshot = this.pendingSnapshot;

      this.pendingSnapshot = null;

      status.markSaving();

      try {
        await gameRepository.replaceAll(snapshot);

        status.markSaved(this.pendingSnapshot !== null);
      } catch (error) {
        // Preserve the latest unsaved snapshot.
        if (this.pendingSnapshot === null) {
          this.pendingSnapshot = snapshot;
        }

        this.clearTimer();

        status.markSaveError(this.getErrorMessage(error));

        throw error;
      }
    }
  }

  // ========================================
  // FLUSH PENDING CHANGES
  // ========================================

  async flush(): Promise<void> {
    if (!this.initialized) {
      return;
    }

    this.clearTimer();

    if (this.activeWrite) {
      await this.activeWrite;

      if (this.pendingSnapshot !== null) {
        await this.flush();
      }

      return;
    }

    if (this.pendingSnapshot === null) {
      return;
    }

    const write = this.drainQueue();

    this.activeWrite = write;

    try {
      await write;
    } finally {
      if (this.activeWrite === write) {
        this.activeWrite = null;
      }
    }
  }

  // ========================================
  // RETRY SAVE
  // ========================================

  async retrySave(): Promise<void> {
    if (!this.initialized) {
      return;
    }

    try {
      this.pendingSnapshot = structuredClone(useGameStore.getState().games);

      usePersistenceStore.getState().markPending();

      await this.flush();
    } catch (error) {
      usePersistenceStore.getState().markSaveError(this.getErrorMessage(error));

      throw error;
    }
  }

  // ========================================
  // UTILITIES
  // ========================================

  private clearTimer(): void {
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);

      this.saveTimer = null;
    }
  }

  private getErrorMessage(error: unknown): string {
    return error instanceof Error
      ? error.message
      : "An unexpected persistence error occurred.";
  }

  isInitialized(): boolean {
    return this.initialized;
  }
  // ========================================
  // RESTORE COORDINATION
  // ========================================

  async pauseAutoSave(): Promise<void> {
    this.autoSavePaused = true;

    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }

    try {
      await this.flush();
    } catch (error) {
      this.autoSavePaused = false;
      throw error;
    }
  }

  resumeAutoSave(): void {
    this.autoSavePaused = false;
  }
}

export const gamePersistenceService = new GamePersistenceService();
