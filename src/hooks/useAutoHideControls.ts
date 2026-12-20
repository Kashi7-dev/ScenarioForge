import { useCallback, useEffect, useRef, useState } from "react";

export function useAutoHideControls(isPlaying: boolean, delay = 3000) {
  const [visible, setVisible] = useState(true);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ==========================================
  // TIMER MANAGEMENT
  // ==========================================

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // ==========================================
  // SHOW CONTROLS
  // ==========================================

  const showControls = useCallback(() => {
    clearTimer();

    setVisible(true);

    if (!isPlaying) return;

    timerRef.current = setTimeout(
      () => {
        setVisible(false);
        timerRef.current = null;
      },
      Math.max(500, delay),
    );
  }, [isPlaying, delay, clearTimer]);

  // ==========================================
  // HIDE CONTROLS
  // ==========================================

  const hideControls = useCallback(() => {
    clearTimer();

    if (isPlaying) {
      setVisible(false);
    }
  }, [isPlaying, clearTimer]);

  // ==========================================
  // TOGGLE
  // ==========================================

  const toggleControls = useCallback(() => {
    if (!isPlaying) {
      showControls();
      return;
    }

    if (visible) {
      hideControls();
    } else {
      showControls();
    }
  }, [isPlaying, visible, showControls, hideControls]);

  // ==========================================
  // PLAYBACK STATE SYNCHRONIZATION
  // ==========================================

  useEffect(() => {
    if (isPlaying) {
      showControls();
    } else {
      clearTimer();
      setVisible(true);
    }

    return clearTimer;
  }, [isPlaying, showControls, clearTimer]);

  // ==========================================
  // CLEANUP
  // ==========================================

  useEffect(() => {
    return clearTimer;
  }, [clearTimer]);

  return {
    visible,
    showControls,
    hideControls,
    toggleControls,
    clearTimer,
  };
}
