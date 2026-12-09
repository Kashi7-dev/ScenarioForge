import { useEffect, useRef, useState } from "react";

export function useFullscreen<T extends HTMLElement>() {
  const containerRef = useRef<T>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isImmersive, setIsImmersive] = useState(false);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);
  useEffect(() => {
    if (!isFullscreen && !isImmersive) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isFullscreen, isImmersive]);

  async function enterFullscreen() {
    const element = containerRef.current;

    if (!element) return;

    try {
      if (
        document.fullscreenEnabled &&
        typeof element.requestFullscreen === "function"
      ) {
        await element.requestFullscreen();
      } else {
        setIsImmersive(true);
      }
    } catch {
      setIsImmersive(true);
    }
  }

  async function exitFullscreen() {
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      }
    } finally {
      setIsImmersive(false);
    }
  }

  async function toggleFullscreen() {
    if (isFullscreen || isImmersive) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }

  return {
    containerRef,
    isFullscreen,
    isImmersive,
    isExpanded: isFullscreen || isImmersive,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}
