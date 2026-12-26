import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Rewind,
  FastForward,
  Maximize,
  Minimize,
} from "lucide-react";

import type { useVideoPlayer } from "../hooks/useVideoPlayer";

import "../styles/VideoControls.css";

interface VideoControlsProps {
  player: Omit<ReturnType<typeof useVideoPlayer>, "videoRef">;

  isFullscreen?: boolean;

  onToggleFullscreen?: () => void | Promise<void>;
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

export default function VideoControls({
  player,
  isFullscreen = false,
  onToggleFullscreen,
}: VideoControlsProps) {
  const hasDuration = Number.isFinite(player.duration) && player.duration > 0;

  const progress = hasDuration
    ? Math.min(100, Math.max(0, (player.currentTime / player.duration) * 100))
    : 0;

  const remainingTime = hasDuration
    ? Math.max(0, player.duration - player.currentTime)
    : 0;

  const isVolumeMuted = player.isMuted || player.volume === 0;

  const canInteract = hasDuration;

  return (
    <div className="video-controls">
      {/* PROGRESS BAR */}

      <div className="video-progress-container">
        <input
          className="video-progress"
          type="range"
          min={0}
          max={hasDuration ? player.duration : 0}
          step={0.1}
          value={Math.min(
            player.currentTime,
            hasDuration ? player.duration : 0,
          )}
          disabled={!canInteract}
          aria-label="Tiến trình video"
          aria-valuetext={`${formatTime(player.currentTime)} / ${formatTime(player.duration)}`}
          style={{
            background: `linear-gradient(
              to right,
              #60a5fa ${progress}%,
              #334155 ${progress}%
            )`,
          }}
          onChange={(event) => {
            const value = Number(event.target.value);

            if (Number.isFinite(value)) {
              player.seek(value);
            }
          }}
        />
      </div>

      {/* CONTROL ROW */}

      <div className="video-controls-row">
        {/* LEFT GROUP */}

        <div className="video-controls-group">
          <button
            type="button"
            className="video-control-button"
            onClick={() => {
              void player.togglePlay();
            }}
            aria-label={player.isPlaying ? "Tạm dừng" : "Phát video"}
            title={player.isPlaying ? "Tạm dừng" : "Phát video"}
          >
            {player.isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>

          <button
            type="button"
            className="video-control-button video-skip"
            disabled={!canInteract}
            onClick={() => player.skip(-10)}
            aria-label="Lùi 10 giây"
            title="Lùi 10 giây"
          >
            <Rewind size={18} />
          </button>

          <button
            type="button"
            className="video-control-button video-skip"
            disabled={!canInteract}
            onClick={() => player.skip(10)}
            aria-label="Tiến 10 giây"
            title="Tiến 10 giây"
          >
            <FastForward size={18} />
          </button>

          <div className="video-time" aria-live="off">
            <span>{formatTime(player.currentTime)}</span>

            <span aria-hidden="true"> / </span>

            <span>{formatTime(player.duration)}</span>
          </div>
        </div>

        {/* RIGHT GROUP */}

        <div className="video-controls-group">
          <button
            type="button"
            className="video-control-button"
            onClick={player.toggleMute}
            aria-label={isVolumeMuted ? "Bật âm thanh" : "Tắt âm thanh"}
            title={isVolumeMuted ? "Bật âm thanh" : "Tắt âm thanh"}
          >
            {isVolumeMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>

          <input
            type="range"
            className="video-volume"
            min={0}
            max={1}
            step={0.05}
            value={isVolumeMuted ? 0 : player.volume}
            aria-label="Âm lượng"
            aria-valuetext={`${Math.round(
              (isVolumeMuted ? 0 : player.volume) * 100,
            )}%`}
            onChange={(event) => {
              player.changeVolume(Number(event.target.value));
            }}
          />

          <select
            className="video-speed"
            aria-label="Tốc độ phát"
            value={player.playbackRate}
            onChange={(event) => {
              player.changePlaybackRate(Number(event.target.value));
            }}
          >
            <option value={0.5}>0.5x</option>
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>

          {/* FULLSCREEN */}

          <button
            type="button"
            className="video-control-button video-fullscreen"
            onClick={() => {
              void onToggleFullscreen?.();
            }}
            aria-label={
              isFullscreen ? "Thoát toàn màn hình" : "Mở toàn màn hình"
            }
            title={isFullscreen ? "Thoát toàn màn hình" : "Mở toàn màn hình"}
          >
            {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
        </div>
      </div>

      {/* SCREEN READER */}

      <span className="sr-only">
        Thời gian còn lại: {formatTime(remainingTime)}
      </span>
    </div>
  );
}
