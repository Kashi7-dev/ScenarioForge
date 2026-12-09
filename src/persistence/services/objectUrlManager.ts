interface ObjectUrlEntry {
  url: string;
  blob: Blob;
}

export interface ObjectUrlReplacement {
  urls: Map<string, string>;
  commit: () => void;
  rollback: () => void;
}

class ObjectUrlManager {
  private entries = new Map<string, ObjectUrlEntry>();

  // ========================================
  // CREATE OR REUSE
  // ========================================

  create(mediaId: string, blob: Blob): string {
    this.validateEntry(mediaId, blob);

    const existing = this.entries.get(mediaId);

    if (existing) {
      if (existing.blob === blob) {
        return existing.url;
      }

      throw new Error(`Media ${mediaId} already has an active Object URL.`);
    }

    const url = URL.createObjectURL(blob);

    this.entries.set(mediaId, { url, blob });

    return url;
  }

  // ========================================
  // PREPARE ATOMIC REPLACEMENT
  // ========================================

  prepareReplacement(
    items: Array<{ mediaId: string; blob: Blob }>,
  ): ObjectUrlReplacement {
    const stagedEntries = new Map<string, ObjectUrlEntry>();
    const urls = new Map<string, string>();

    let committed = false;
    let rolledBack = false;

    try {
      for (const item of items) {
        this.validateEntry(item.mediaId, item.blob);

        if (stagedEntries.has(item.mediaId)) {
          throw new Error(`Duplicate media ID in replacement: ${item.mediaId}`);
        }

        const url = URL.createObjectURL(item.blob);

        stagedEntries.set(item.mediaId, {
          url,
          blob: item.blob,
        });

        urls.set(item.mediaId, url);
      }
    } catch (error) {
      for (const entry of stagedEntries.values()) {
        URL.revokeObjectURL(entry.url);
      }

      throw error;
    }

    return {
      urls,

      commit: () => {
        if (committed || rolledBack) {
          throw new Error("Object URL replacement has already been finalized.");
        }

        // Revoke old URLs only after all new URLs exist.
        for (const entry of this.entries.values()) {
          URL.revokeObjectURL(entry.url);
        }

        this.entries = stagedEntries;
        committed = true;
      },

      rollback: () => {
        if (committed || rolledBack) {
          return;
        }

        for (const entry of stagedEntries.values()) {
          URL.revokeObjectURL(entry.url);
        }

        rolledBack = true;
      },
    };
  }

  // ========================================
  // GETTERS
  // ========================================

  get(mediaId: string): string | undefined {
    return this.entries.get(mediaId)?.url;
  }

  getBlob(mediaId: string): Blob | undefined {
    return this.entries.get(mediaId)?.blob;
  }

  has(mediaId: string): boolean {
    return this.entries.has(mediaId);
  }

  // ========================================
  // RELEASE
  // ========================================

  revoke(mediaId: string): boolean {
    const entry = this.entries.get(mediaId);

    if (!entry) {
      return false;
    }

    URL.revokeObjectURL(entry.url);
    this.entries.delete(mediaId);

    return true;
  }

  revokeAll(): void {
    for (const entry of this.entries.values()) {
      URL.revokeObjectURL(entry.url);
    }

    this.entries.clear();
  }

  // ========================================
  // VALIDATION
  // ========================================

  private validateEntry(mediaId: string, blob: Blob): void {
    if (!mediaId.trim()) {
      throw new Error("Media ID is required.");
    }

    if (!(blob instanceof Blob) || blob.size === 0) {
      throw new Error("A valid non-empty Blob is required.");
    }
  }

  // ========================================
  // DIAGNOSTICS
  // ========================================

  count(): number {
    return this.entries.size;
  }

  getDiagnostics() {
    return Array.from(this.entries.entries(), ([mediaId, entry]) => ({
      mediaId,
      url: entry.url,
      size: entry.blob.size,
      mimeType: entry.blob.type,
    }));
  }
}

export const objectUrlManager = new ObjectUrlManager();
