import { useCallback, useEffect, useRef } from "react";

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

const MAX_MOVEMENT = 15;
const MAX_PRESS_DURATION = 350;
const MAX_DOUBLE_TAP_DISTANCE = 40;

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

  // ==========================================
  // CALLBACK REFERENCES
  // ==========================================

  useEffect(() => {
    singleTapRef.current = onSingleTap;
    doubleTapRef.current = onDoubleTap;
  }, [onSingleTap, onDoubleTap]);

  // ==========================================
  // TIMER
  // ==========================================

  const clearTapTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetGesture = useCallback(() => {
    clearTapTimer();

    lastTapRef.current = null;
    pointerStartRef.current = null;
  }, [clearTapTimer]);

  useEffect(() => {
    if (!enabled) {
      resetGesture();
    }

    return resetGesture;
  }, [enabled, doubleTapDelay, resetGesture]);

  // ==========================================
  // TAP ZONE
  // ==========================================

  function getTapZone(event: ReactPointerEvent<HTMLElement>): TapZone {
    const rect = event.currentTarget.getBoundingClientRect();

    if (rect.width <= 0) {
      return "center";
    }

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
    if (!enabled || event.pointerType !== "touch") return;

    if (!event.isPrimary) {
      pointerStartRef.current = null;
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
    if (!enabled || event.pointerType !== "touch") return;

    const start = pointerStartRef.current;

    pointerStartRef.current = null;

    if (!start || start.id !== event.pointerId) return;

    const movement = Math.hypot(
      event.clientX - start.x,
      event.clientY - start.y,
    );

    const pressDuration = performance.now() - start.time;

    // Ignore scrolling, swiping and long presses.
    if (movement > MAX_MOVEMENT || pressDuration > MAX_PRESS_DURATION) {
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
      ) <= MAX_DOUBLE_TAP_DISTANCE;

    // ========================================
    // DOUBLE TAP
    // ========================================

    if (isDoubleTap) {
      clearTapTimer();

      lastTapRef.current = null;

      doubleTapRef.current(zone);

      return;
    }

    // ========================================
    // COMPLETE PREVIOUS SINGLE TAP
    // ========================================

    if (previousTap !== null) {
      clearTapTimer();

      lastTapRef.current = null;

      singleTapRef.current();
    }

    // ========================================
    // REGISTER NEW TAP
    // ========================================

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
  }

  return {
    handlePointerDown,
    handlePointerUp,
    handlePointerCancel,
  };
}
