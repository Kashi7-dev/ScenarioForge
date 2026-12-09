import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Rewind,
  FastForward,
} from "lucide-react";

import type { useVideoPlayer } from "../hooks/useVideoPlayer";

import "../styles/VideoControls.css";

interface VideoControlsProps {
  player: ReturnType<typeof useVideoPlayer>;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return "0:00";

  const total = Math.max(0, Math.floor(seconds));

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remaining = total % 60;

  const formattedSeconds = String(remaining).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${formattedSeconds}`;
  }

  return `${minutes}:${formattedSeconds}`;
}

export default function VideoControls({ player }: VideoControlsProps) {
  const progress =
    player.duration > 0
      ? Math.min(100, (player.currentTime / player.duration) * 100)
      : 0;

  return (
    <div className="video-controls">
      {/* Progress bar */}
      <input
        className="video-progress"
        type="range"
        min={0}
        max={player.duration || 0}
        step={0.1}
        value={player.currentTime}
        disabled={player.duration <= 0}
        aria-label="Tiến trình video"
        style={{
          background: `linear-gradient(
            to right,
            #60a5fa ${progress}%,
            #334155 ${progress}%
          )`,
        }}
        onChange={(event) => player.seek(Number(event.target.value))}
      />

      {/* Controls */}
      <div className="video-controls-row">
        <div className="video-controls-group">
          <button
            type="button"
            className="video-control-button"
            onClick={() => void player.togglePlay()}
            aria-label={player.isPlaying ? "Tạm dừng" : "Phát video"}
          >
            {player.isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>

          <button
            type="button"
            className="video-control-button video-skip"
            onClick={() => player.skip(-10)}
            aria-label="Lùi 10 giây"
            title="Lùi 10 giây"
          >
            <Rewind size={18} />
          </button>

          <button
            type="button"
            className="video-control-button video-skip"
            onClick={() => player.skip(10)}
            aria-label="Tiến 10 giây"
            title="Tiến 10 giây"
          >
            <FastForward size={18} />
          </button>

          <span className="video-time">
            {formatTime(player.currentTime)}
            {" / "}
            {formatTime(player.duration)}
          </span>
        </div>

        <div className="video-controls-group">
          <button
            type="button"
            className="video-control-button"
            onClick={player.toggleMute}
            aria-label={player.isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
          >
            {player.isMuted || player.volume === 0 ? (
              <VolumeX size={20} />
            ) : (
              <Volume2 size={20} />
            )}
          </button>

          <input
            type="range"
            className="video-volume"
            min={0}
            max={1}
            step={0.05}
            value={player.isMuted ? 0 : player.volume}
            aria-label="Âm lượng"
            onChange={(event) =>
              player.changeVolume(Number(event.target.value))
            }
          />

          <select
            className="video-speed"
            aria-label="Tốc độ phát"
            value={player.playbackRate}
            onChange={(event) =>
              player.changePlaybackRate(Number(event.target.value))
            }
          >
            <option value={0.5}>0.5x</option>
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
        </div>
      </div>
    </div>
  );
}
