import { useEffect, useRef } from "react";

import type { PointerEvent as ReactPointerEvent } from "react";

export type TapZone = "left" | "center" | "right";

interface TouchGestureOptions {
  enabled?: boolean;
  doubleTapDelay?: number;

  onSingleTap: () => void;

  onDoubleTap: (zone: TapZone) => void;
}

interface TapInfo {
  time: number;
  x: number;
  y: number;
  zone: TapZone;
}

interface PointerStart {
  id: number;
  x: number;
  y: number;
  time: number;
}

export function useTouchGestures({
  enabled = true,
  doubleTapDelay = 300,
  onSingleTap,
  onDoubleTap,
}: TouchGestureOptions) {
  const lastTapRef = useRef<TapInfo | null>(null);

  const pointerStartRef = useRef<PointerStart | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const singleTapRef = useRef(onSingleTap);

  const doubleTapRef = useRef(onDoubleTap);

  // Keep callbacks up to date
  useEffect(() => {
    singleTapRef.current = onSingleTap;
    doubleTapRef.current = onDoubleTap;
  }, [onSingleTap, onDoubleTap]);

  // ==========================================
  // CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      lastTapRef.current = null;
      pointerStartRef.current = null;
    };
  }, [enabled, doubleTapDelay]);

  function clearTapTimer() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  // ==========================================
  // DETERMINE TAP ZONE
  // ==========================================

  function getTapZone(event: ReactPointerEvent<HTMLElement>): TapZone {
    const rect = event.currentTarget.getBoundingClientRect();

    const relativeX = (event.clientX - rect.left) / rect.width;

    if (relativeX < 1 / 3) {
      return "left";
    }

    if (relativeX > 2 / 3) {
      return "right";
    }

    return "center";
  }

  // ==========================================
  // POINTER DOWN
  // ==========================================

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (!enabled) return;

    if (event.pointerType !== "touch") {
      return;
    }

    if (!event.isPrimary) {
      handlePointerCancel();
      return;
    }

    pointerStartRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
    };
  }

  // ==========================================
  // POINTER UP
  // ==========================================

  function handlePointerUp(event: ReactPointerEvent<HTMLElement>) {
    if (!enabled) return;

    if (event.pointerType !== "touch") {
      return;
    }

    const start = pointerStartRef.current;

    pointerStartRef.current = null;

    if (!start || start.id !== event.pointerId) {
      return;
    }

    const movement = Math.hypot(
      event.clientX - start.x,
      event.clientY - start.y,
    );

    const pressDuration = performance.now() - start.time;

    // Ignore swipes and long presses
    if (movement > 15 || pressDuration > 350) {
      handlePointerCancel();
      return;
    }

    const now = performance.now();

    const zone = getTapZone(event);

    const previousTap = lastTapRef.current;

    const isDoubleTap =
      previousTap !== null &&
      now - previousTap.time <= doubleTapDelay &&
      previousTap.zone === zone &&
      Math.hypot(
        event.clientX - previousTap.x,
        event.clientY - previousTap.y,
      ) <= 40;

    if (isDoubleTap) {
      clearTapTimer();

      lastTapRef.current = null;

      doubleTapRef.current(zone);

      return;
    }

    // Complete an unrelated previous tap
    if (previousTap !== null) {
      clearTapTimer();

      singleTapRef.current();
    }

    lastTapRef.current = {
      time: now,
      x: event.clientX,
      y: event.clientY,
      zone,
    };

    clearTapTimer();

    timerRef.current = setTimeout(() => {
      lastTapRef.current = null;
      timerRef.current = null;

      singleTapRef.current();
    }, doubleTapDelay);
  }

  // ==========================================
  // POINTER CANCEL
  // ==========================================

  function handlePointerCancel() {
    pointerStartRef.current = null;

    lastTapRef.current = null;

    clearTapTimer();
  }

  return {
    handlePointerDown,
    handlePointerUp,
    handlePointerCancel,
  };
}
