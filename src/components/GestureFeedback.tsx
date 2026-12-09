import { Rewind, FastForward, Play, Pause } from "lucide-react";

import "../styles/GestureFeedback.css";

export type GestureAction = "backward" | "forward" | "play" | "pause";

interface GestureFeedbackProps {
  action: GestureAction;
  seconds?: number;
}

export default function GestureFeedback({
  action,
  seconds = 10,
}: GestureFeedbackProps) {
  const isSeek = action === "backward" || action === "forward";

  const Icon =
    action === "backward"
      ? Rewind
      : action === "forward"
        ? FastForward
        : action === "play"
          ? Play
          : Pause;

  const label =
    action === "backward"
      ? "Tua lùi"
      : action === "forward"
        ? "Tua tới"
        : action === "play"
          ? "Phát video"
          : "Tạm dừng";

  return (
    <div className={`gesture-feedback gesture-${action}`} aria-hidden="true">
      <div className="gesture-feedback-circle">
        <Icon size={30} fill="currentColor" />

        {isSeek && <strong>{seconds}s</strong>}

        <span>{label}</span>
      </div>
    </div>
  );
}
