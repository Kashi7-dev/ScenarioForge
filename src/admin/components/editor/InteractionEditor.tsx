import { useRef, useState } from "react";

import {
  Settings2,
  Zap,
  Flag,
  Clock,
  Film,
  Save,
  RotateCcw,
  AlertCircle,
  LoaderCircle,
  Play,
  MapPin,
} from "lucide-react";

import type { GameScene, InteractionConfig } from "../../../types/game";

import useVideoMetadata from "../../hooks/useVideoMetadata";

import {
  getSceneInteraction,
  validateInteraction,
  updateSceneInteraction,
  isSameInteraction,
  formatVideoTime,
} from "../../services/interactionService";

import "../../styles/InteractionEditor.css";

// ==========================================
// TYPES
// ==========================================

interface InteractionEditorProps {
  gameId: string;
  scene: GameScene;
}

type TriggerType = InteractionConfig["trigger"];

const TRIGGER_OPTIONS = [
  {
    value: "immediate",
    title: "Immediate",
    description: "Show choices as soon as the scene starts.",
    icon: Zap,
  },
  {
    value: "media-end",
    title: "After Video Ends",
    description: "Show choices when video playback finishes.",
    icon: Flag,
  },
  {
    value: "timestamp",
    title: "Specific Timestamp",
    description: "Pause the video and show choices at a specific time.",
    icon: Clock,
  },
] as const;

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function InteractionEditor({
  gameId,
  scene,
}: InteractionEditorProps) {
  const currentConfig = getSceneInteraction(scene);

  const hasVideo = scene.media?.type === "video";

  const videoUrl = hasVideo ? scene.media?.url : undefined;

  const metadata = useVideoMetadata(videoUrl);

  const duration = metadata.status === "ready" ? metadata.duration : undefined;

  const videoRef = useRef<HTMLVideoElement>(null);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [trigger, setTrigger] = useState<TriggerType>(currentConfig.trigger);

  const [timestamp, setTimestamp] = useState(
    currentConfig.trigger === "timestamp"
      ? String(currentConfig.timestamp)
      : "0",
  );

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [previewError, setPreviewError] = useState("");

  // ========================================
  // DERIVED STATE
  // ========================================

  const timestampValue =
    timestamp.trim() === "" ? Number.NaN : Number(timestamp);

  const draftConfig: InteractionConfig =
    trigger === "timestamp"
      ? {
          trigger: "timestamp",
          timestamp: timestampValue,
        }
      : trigger === "media-end"
        ? {
            trigger: "media-end",
          }
        : {
            trigger: "immediate",
          };

  const validation = validateInteraction(scene, draftConfig, duration);

  const isDirty = !isSameInteraction(currentConfig, draftConfig);

  const maxTimestamp =
    duration !== undefined
      ? Math.max(0, (Math.ceil(duration * 10) - 1) / 10)
      : 0;

  const sliderValue = Number.isFinite(timestampValue)
    ? Math.max(0, Math.min(timestampValue, maxTimestamp))
    : 0;

  const progress =
    duration !== undefined && Number.isFinite(timestampValue)
      ? Math.max(0, Math.min(100, (timestampValue / duration) * 100))
      : 0;

  // ========================================
  // CHANGE TRIGGER
  // ========================================

  function handleTriggerChange(value: TriggerType) {
    if (!hasVideo && value !== "immediate") {
      return;
    }

    setTrigger(value);
    setError("");
    setSuccess("");
  }

  // ========================================
  // CHANGE TIMESTAMP
  // ========================================

  function handleTimestampChange(value: string) {
    setTimestamp(value);
    setError("");
    setSuccess("");
  }

  // ========================================
  // SEEK VIDEO TO TIMESTAMP
  // ========================================

  function handleSeekToTimestamp() {
    const video = videoRef.current;

    if (
      !video ||
      video.readyState < 1 ||
      !Number.isFinite(timestampValue) ||
      !validation.valid
    ) {
      return;
    }

    try {
      video.pause();

      video.currentTime = timestampValue;

      setPreviewError("");
    } catch {
      setPreviewError("Unable to seek to this timestamp.");
    }
  }

  // ========================================
  // CAPTURE CURRENT VIDEO TIME
  // ========================================

  function handleCaptureTime() {
    const video = videoRef.current;

    if (!video || video.readyState < 1 || duration === undefined) {
      return;
    }

    const currentTime = video.currentTime;

    if (
      !Number.isFinite(currentTime) ||
      currentTime < 0 ||
      currentTime >= duration
    ) {
      setPreviewError("Select a point before the video ends.");

      return;
    }

    const roundedTime = Math.floor(currentTime * 1000) / 1000;

    handleTimestampChange(String(roundedTime));

    setTrigger("timestamp");

    setPreviewError("");
  }

  // ========================================
  // SAVE CONFIGURATION
  // ========================================

  function handleSave() {
    setError("");
    setSuccess("");

    try {
      updateSceneInteraction(gameId, scene.id, draftConfig, duration);

      setSuccess("Interaction configuration saved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save configuration.",
      );
    }
  }

  // ========================================
  // RESET CONFIGURATION
  // ========================================

  function handleReset() {
    setTrigger(currentConfig.trigger);

    setTimestamp(
      currentConfig.trigger === "timestamp"
        ? String(currentConfig.timestamp)
        : "0",
    );

    setError("");
    setSuccess("");
    setPreviewError("");
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="interaction-editor">
      {/* HEADER */}

      <header className="interaction-heading">
        <Settings2 size={21} />

        <div>
          <h3>Interaction Configuration</h3>

          <p>Configure when player choices become available.</p>
        </div>
      </header>

      {/* VIDEO METADATA */}

      {hasVideo ? (
        <div className="interaction-metadata">
          <Film size={24} />

          <div>
            <strong>Video Information</strong>

            {metadata.status === "loading" && (
              <span>
                <LoaderCircle size={15} className="interaction-spinner" />
                Loading metadata...
              </span>
            )}

            {metadata.status === "ready" && (
              <span>
                Duration: {metadata.duration.toFixed(3)}s{" · "}
                {metadata.width}
                {" × "}
                {metadata.height}
              </span>
            )}

            {metadata.status === "error" && (
              <span className="interaction-warning">{metadata.error}</span>
            )}
          </div>
        </div>
      ) : (
        <div className="interaction-notice">
          <AlertCircle size={19} />

          <span>
            Assign a video to this scene to enable video-based interaction.
          </span>
        </div>
      )}

      {/* TRIGGER OPTIONS */}

      <div
        className="interaction-options"
        role="group"
        aria-label="Interaction trigger"
      >
        {TRIGGER_OPTIONS.map((option) => {
          const Icon = option.icon;

          const disabled = !hasVideo && option.value !== "immediate";

          const selected = trigger === option.value;

          return (
            <button
              key={option.value}
              type="button"
              className={
                selected
                  ? "interaction-option is-selected"
                  : "interaction-option"
              }
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => handleTriggerChange(option.value)}
            >
              <Icon size={23} />

              <div>
                <strong>{option.title}</strong>

                <span>{option.description}</span>
              </div>

              <span className="interaction-radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/* TIMESTAMP CONFIGURATION */}

      {trigger === "timestamp" && hasVideo && (
        <div className="interaction-timestamp">
          <div className="interaction-timestamp-header">
            <h4>Decision Timestamp</h4>

            <strong>
              {Number.isFinite(timestampValue) ? `${timestampValue}s` : "--"}
            </strong>
          </div>

          <div className="admin-form-field">
            <label htmlFor="decision-timestamp">Timestamp in seconds</label>

            <input
              id="decision-timestamp"
              type="number"
              min="0"
              step="any"
              value={timestamp}
              onChange={(event) => handleTimestampChange(event.target.value)}
            />

            <small>
              Enter the exact time at which the player must make a decision.
            </small>
          </div>

          {duration !== undefined && (
            <div className="interaction-timeline">
              <input
                type="range"
                min={0}
                max={maxTimestamp}
                step={0.1}
                value={sliderValue}
                disabled={maxTimestamp === 0}
                aria-label="Decision timestamp timeline"
                onChange={(event) => handleTimestampChange(event.target.value)}
              />

              <div className="interaction-timeline-labels">
                <span>00:00</span>

                <span>{formatVideoTime(duration / 2)}</span>

                <span>{formatVideoTime(duration)}</span>
              </div>

              <div className="interaction-progress-track">
                <div
                  className="interaction-progress-fill"
                  style={{
                    width: `${progress}%`,
                  }}
                />
              </div>

              <small>{progress.toFixed(1)}% of video duration</small>
            </div>
          )}

          {/* VIDEO PREVIEW */}

          {videoUrl && (
            <div className="interaction-preview">
              <h4>Video Preview</h4>

              <video
                ref={videoRef}
                src={videoUrl}
                controls
                playsInline
                preload="metadata"
                onError={() => setPreviewError("Unable to preview video.")}
              />

              <div className="interaction-preview-actions">
                <button
                  type="button"
                  className="admin-button admin-button-secondary"
                  disabled={!validation.valid}
                  onClick={handleSeekToTimestamp}
                >
                  <Play size={16} />
                  Seek to Timestamp
                </button>

                <button
                  type="button"
                  className="admin-button admin-button-secondary"
                  disabled={metadata.status !== "ready"}
                  onClick={handleCaptureTime}
                >
                  <MapPin size={16} />
                  Use Current Time
                </button>
              </div>

              {previewError && (
                <p className="interaction-error" role="alert">
                  {previewError}
                </p>
              )}

              <small>
                Play or seek the video, then use its current time as the
                decision timestamp.
              </small>
            </div>
          )}
        </div>
      )}

      {/* CONFIGURATION SUMMARY */}

      <div className="interaction-summary">
        <Clock size={18} />

        <span>
          {trigger === "immediate"
            ? "Choices appear immediately."
            : trigger === "media-end"
              ? "Choices appear when the video finishes."
              : validation.valid
                ? `Choices appear at ${timestampValue} seconds.`
                : "Configure a valid decision timestamp."}
        </span>
      </div>

      {/* VALIDATION MESSAGE */}

      {!validation.valid && (
        <p className="interaction-error" role="alert">
          {validation.error}
        </p>
      )}

      {error && (
        <p className="interaction-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="interaction-success" role="status">
          {success}
        </p>
      )}

      {/* FOOTER */}

      <footer className="interaction-footer">
        <span className="interaction-save-status">
          {isDirty ? "Unsaved changes" : "No pending changes"}
        </span>

        <div className="interaction-footer-actions">
          <button
            type="button"
            className="admin-button admin-button-secondary"
            disabled={!isDirty}
            onClick={handleReset}
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="button"
            className="admin-button admin-button-primary"
            disabled={!isDirty || !validation.valid}
            onClick={handleSave}
          >
            <Save size={16} />
            Save Configuration
          </button>
        </div>
      </footer>
    </section>
  );
}
