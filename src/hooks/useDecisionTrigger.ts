import { useRef } from "react";

interface DecisionTriggerOptions {
  timestamp?: number;
  onReached?: () => void;
}

export function useDecisionTrigger({
  timestamp,
  onReached,
}: DecisionTriggerOptions) {
  const triggeredRef = useRef(false);

  function checkDecisionPoint(video: HTMLVideoElement) {
    if (triggeredRef.current) return;

    if (
      timestamp === undefined ||
      !Number.isFinite(timestamp) ||
      timestamp <= 0
    ) {
      return;
    }

    if (video.currentTime >= timestamp) {
      // Prevent duplicate trigger
      triggeredRef.current = true;

      // Pause playback
      video.pause();

      // Return to the configured decision point
      video.currentTime = timestamp;

      // Notify parent component
      onReached?.();
    }
  }

  function resetDecisionPoint() {
    triggeredRef.current = false;
  }

  return {
    checkDecisionPoint,
    resetDecisionPoint,
  };
}
