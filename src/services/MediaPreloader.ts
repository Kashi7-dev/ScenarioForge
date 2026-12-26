import type { GameMedia } from "../types/game";

export type PreloadStatus = "loading" | "ready" | "error";

interface CacheEntry {
  status: PreloadStatus;
  promise: Promise<boolean>;
  element: HTMLImageElement | HTMLVideoElement;
  dispose: () => void;
}

class MediaPreloader {
  private cache = new Map<string, CacheEntry>();

  private readonly maxEntries = 6;

  private readonly timeout = 15000;

  private getKey(media: GameMedia): string {
    return `${media.type}:${media.url}`;
  }

  // ==========================================
  // PUBLIC PRELOAD METHOD
  // ==========================================

  preload(media: GameMedia): Promise<boolean> {
    const key = this.getKey(media);

    const existing = this.cache.get(key);

    if (existing && existing.status !== "error") {
      return existing.promise;
    }

    if (existing) {
      existing.dispose();
      this.cache.delete(key);
    }

    this.evictIfNeeded();

    const element =
      media.type === "image" ? new Image() : document.createElement("video");

    const entry: CacheEntry = {
      status: "loading",
      promise: Promise.resolve(false),
      element,
      dispose: () => {},
    };

    this.cache.set(key, entry);

    entry.promise = new Promise<boolean>((resolve) => {
      let settled = false;

      let timer: ReturnType<typeof setTimeout> | null = null;

      const cleanupListeners = () => {
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }

        element.removeEventListener("load", handleReady);

        element.removeEventListener("loadedmetadata", handleReady);

        element.removeEventListener("error", handleError);
      };

      const finish = (success: boolean) => {
        if (settled) return;

        settled = true;

        cleanupListeners();

        entry.status = success ? "ready" : "error";

        resolve(success);
      };

      const handleReady = () => finish(true);

      const handleError = () => finish(false);

      entry.dispose = () => {
        finish(false);

        if (element instanceof HTMLVideoElement) {
          element.pause();
          element.removeAttribute("src");
          element.load();
        } else {
          element.removeAttribute("src");
        }
      };

      element.addEventListener("error", handleError);

      timer = setTimeout(handleError, this.timeout);

      if (element instanceof HTMLVideoElement) {
        element.preload = "metadata";
        element.muted = true;
        element.playsInline = true;

        element.addEventListener("loadedmetadata", handleReady);

        element.src = media.url;
        element.load();
      } else {
        element.addEventListener("load", handleReady);

        element.src = media.url;
      }
    });

    return entry.promise;
  }

  // ==========================================
  // CACHE MANAGEMENT
  // ==========================================

  getStatus(media: GameMedia): PreloadStatus | "idle" {
    return this.cache.get(this.getKey(media))?.status ?? "idle";
  }

  private evictIfNeeded(): void {
    while (this.cache.size >= this.maxEntries) {
      const oldestKey = this.cache.keys().next().value;

      if (oldestKey === undefined) break;

      const entry = this.cache.get(oldestKey);

      entry?.dispose();

      this.cache.delete(oldestKey);
    }
  }

  retainOnly(mediaList: GameMedia[]): void {
    const allowedKeys = new Set(mediaList.map((media) => this.getKey(media)));

    for (const [key, entry] of this.cache) {
      if (!allowedKeys.has(key)) {
        entry.dispose();
        this.cache.delete(key);
      }
    }
  }

  getCacheInfo() {
    return Array.from(this.cache.entries()).map(([key, entry]) => ({
      key,
      status: entry.status,
    }));
  }

  clear(): void {
    for (const entry of this.cache.values()) {
      entry.dispose();
    }

    this.cache.clear();
  }
}

export const mediaPreloader = new MediaPreloader();
