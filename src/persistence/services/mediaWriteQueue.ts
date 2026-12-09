class MediaWriteQueue {
  private tail: Promise<void> = Promise.resolve();

  private pendingCount = 0;

  private paused = false;

  enqueue<T>(operation: () => Promise<T>): Promise<T> {
    if (this.paused) {
      return Promise.reject(
        new Error(
          "Media writes are temporarily paused during workspace restore.",
        ),
      );
    }

    this.pendingCount++;

    const result = this.tail.then(() => operation());

    const tracked = result.finally(() => {
      this.pendingCount--;
    });

    // A failed operation must not block subsequent operations.
    this.tail = tracked.then(
      () => undefined,
      () => undefined,
    );

    return tracked;
  }

  /**
   * Prevent new writes and wait for all existing writes.
   */
  async pauseAndFlush(): Promise<void> {
    this.paused = true;

    await this.tail;
  }

  /**
   * Allow new writes after the protected operation finishes.
   */
  resume(): void {
    this.paused = false;
  }

  async flush(): Promise<void> {
    await this.tail;
  }

  getPendingCount(): number {
    return this.pendingCount;
  }

  isBusy(): boolean {
    return this.pendingCount > 0;
  }

  isPaused(): boolean {
    return this.paused;
  }
}

export const mediaWriteQueue = new MediaWriteQueue();
