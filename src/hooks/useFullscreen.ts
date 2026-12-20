import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

interface VideoElementWithFullscreen extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
}

interface ElementWithFullscreen extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface DocumentWithFullscreen extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

export function useFullscreen<T extends HTMLElement>(
  videoRef?: RefObject<HTMLVideoElement | null>,
) {
  const containerRef = useRef<T>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isImmersive, setIsImmersive] = useState(false);

  const syncFullscreenState = useCallback(() => {
    const doc = document as DocumentWithFullscreen;

    const video = videoRef?.current as
      | VideoElementWithFullscreen
      | null
      | undefined;

    const nativeFullscreen = video?.webkitDisplayingFullscreen ?? false;

    const fullscreenElement =
      document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;

    setIsFullscreen(
      fullscreenElement === containerRef.current || nativeFullscreen,
    );
  }, [videoRef]);

  // ==========================================
  // FULLSCREEN EVENTS
  // ==========================================

  useEffect(() => {
    const video = videoRef?.current as
      | VideoElementWithFullscreen
      | null
      | undefined;

    document.addEventListener("fullscreenchange", syncFullscreenState);

    document.addEventListener("webkitfullscreenchange", syncFullscreenState);

    video?.addEventListener("webkitbeginfullscreen", syncFullscreenState);

    video?.addEventListener("webkitendfullscreen", syncFullscreenState);

    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreenState);

      document.removeEventListener(
        "webkitfullscreenchange",
        syncFullscreenState,
      );

      video?.removeEventListener("webkitbeginfullscreen", syncFullscreenState);

      video?.removeEventListener("webkitendfullscreen", syncFullscreenState);
    };
  }, [videoRef, syncFullscreenState]);

  // ==========================================
  // BODY SCROLL LOCK
  // ==========================================

  useEffect(() => {
    if (!isFullscreen && !isImmersive) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isFullscreen, isImmersive]);

  // ==========================================
  // ESCAPE KEY
  // ==========================================

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isImmersive) {
        setIsImmersive(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isImmersive]);

  // ==========================================
  // ENTER FULLSCREEN
  // ==========================================

  const enterFullscreen = useCallback(async () => {
    const element = containerRef.current as ElementWithFullscreen | null;

    const video = videoRef?.current as
      | VideoElementWithFullscreen
      | null
      | undefined;

    if (!element) return;

    try {
      if (
        document.fullscreenEnabled &&
        typeof element.requestFullscreen === "function"
      ) {
        await element.requestFullscreen();

        setIsImmersive(false);

        return;
      }

      if (element.webkitRequestFullscreen) {
        await element.webkitRequestFullscreen();

        setIsImmersive(false);

        return;
      }

      // Native iOS video fullscreen fallback.

      if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();

        return;
      }

      // CSS immersive fallback.

      setIsImmersive(true);
    } catch (error) {
      console.warn("Fullscreen API unavailable. Using immersive mode.", error);

      setIsImmersive(true);
    }
  }, [videoRef]);

  // ==========================================
  // EXIT FULLSCREEN
  // ==========================================

  const exitFullscreen = useCallback(async () => {
    const doc = document as DocumentWithFullscreen;

    const video = videoRef?.current as
      | VideoElementWithFullscreen
      | null
      | undefined;

    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else if (doc.webkitFullscreenElement === containerRef.current) {
        await doc.webkitExitFullscreen?.();
      } else if (video?.webkitDisplayingFullscreen) {
        video.webkitExitFullscreen?.();
      }
    } catch (error) {
      console.warn("Unable to exit fullscreen:", error);
    } finally {
      setIsImmersive(false);

      syncFullscreenState();
    }
  }, [videoRef, syncFullscreenState]);

  // ==========================================
  // TOGGLE
  // ==========================================

  const toggleFullscreen = useCallback(async () => {
    const doc = document as DocumentWithFullscreen;

    const video = videoRef?.current as
      | VideoElementWithFullscreen
      | null
      | undefined;

    const nativeFullscreen = video?.webkitDisplayingFullscreen ?? false;

    const elementFullscreen = Boolean(
      document.fullscreenElement || doc.webkitFullscreenElement,
    );

    if (isImmersive || elementFullscreen || nativeFullscreen) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }, [isImmersive, videoRef, enterFullscreen, exitFullscreen]);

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
