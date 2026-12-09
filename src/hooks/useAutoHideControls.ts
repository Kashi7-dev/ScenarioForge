import { useCallback, useEffect, useRef, useState } from "react";

export function useAutoHideControls(isPlaying: boolean, delay = 3000) {
  const [visible, setVisible] = useState(true);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showControls = useCallback(() => {
    clearTimer();
    setVisible(true);

    if (isPlaying) {
      timerRef.current = setTimeout(() => {
        setVisible(false);
      }, delay);
    }
  }, [isPlaying, delay, clearTimer]);

  const hideControls = useCallback(() => {
    clearTimer();

    if (isPlaying) {
      setVisible(false);
    }
  }, [isPlaying, clearTimer]);

  function toggleControls() {
    if (!isPlaying) {
      showControls();
      return;
    }

    if (visible) {
      hideControls();
    } else {
      showControls();
    }
  }

  useEffect(() => {
    showControls();

    return clearTimer;
  }, [showControls, clearTimer]);

  return {
    visible,
    showControls,
    hideControls,
    toggleControls,
    clearTimer,
  };
}
