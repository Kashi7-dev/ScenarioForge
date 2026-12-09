import { useState, useEffect, useRef } from "react";

import { Play } from "lucide-react";

import type { GameMedia } from "../types/game";

import { useVideoPlayer } from "../hooks/useVideoPlayer";
import { useAutoHideControls } from "../hooks/useAutoHideControls";
import { useDecisionTrigger } from "../hooks/useDecisionTrigger";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";

import { useTouchGestures } from "../hooks/useTouchGestures";

import type { TapZone } from "../hooks/useTouchGestures";

import VideoControls from "./VideoControls";

import GestureFeedback from "./GestureFeedback";

import type { GestureAction } from "./GestureFeedback";

import "../styles/MediaContent.css";

type MediaStatus = "loading" | "ready" | "error";

interface MediaPlayerProps {
  media?: GameMedia;
  alt?: string;

  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;

  decisionTimestamp?: number;
  onDecisionReached?: () => void;

  onReady?: () => void;
  onEnded?: () => void;
  onError?: () => void;
  onRetry?: () => void;
}

interface FeedbackState {
  action: GestureAction;
  seconds?: number;
  id: number;
}

// ==========================================
// MEDIA PLAYER WRAPPER
// ==========================================

export default function MediaPlayer(props: MediaPlayerProps) {
  const mediaKey = props.media
    ? `${props.media.type}:${props.media.url}`
    : "empty";

  return <MediaPlayerContent key={mediaKey} {...props} />;
}

// ==========================================
// MEDIA PLAYER CONTENT
// ==========================================

function MediaPlayerContent({
  media,
  alt = "ScenarioForge media",

  autoPlay = false,
  muted = false,
  loop = false,
  controls = true,

  decisionTimestamp,
  onDecisionReached,

  onReady,
  onEnded,
  onError,
  onRetry,
}: MediaPlayerProps) {
  // ==========================================
  // STATE
  // ==========================================

  const [status, setStatus] = useState<MediaStatus>(
    media ? "loading" : "ready",
  );

  const [retryCount, setRetryCount] = useState(0);

  const [hasStarted, setHasStarted] = useState(false);

  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const feedbackIdRef = useRef(0);

  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ==========================================
  // CUSTOM HOOKS
  // ==========================================

  const player = useVideoPlayer();

  const autoHide = useAutoHideControls(player.isPlaying, 3000);

  const decisionTrigger = useDecisionTrigger({
    timestamp: decisionTimestamp,
    onReached: onDecisionReached,
  });

  // ==========================================
  // DERIVED VARIABLES
  // ==========================================

  const isVideo = media?.type === "video";

  const canControlVideo = isVideo && controls && status !== "error";

  const showCenterPlay = canControlVideo && !player.isPlaying && !hasStarted;

  const showControls =
    canControlVideo && (autoHide.visible || !player.isPlaying);

  // ==========================================
  // FEEDBACK CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);

        feedbackTimerRef.current = null;
      }
    };
  }, []);

  function clearFeedback() {
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);

      feedbackTimerRef.current = null;
    }

    setFeedback(null);
  }

  function showGestureFeedback(action: GestureAction, seconds?: number) {
    clearFeedback();

    feedbackIdRef.current += 1;

    setFeedback({
      action,
      seconds,
      id: feedbackIdRef.current,
    });

    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null);

      feedbackTimerRef.current = null;
    }, 650);
  }

  // ==========================================
  // KEYBOARD CONTROLS
  // ==========================================

  useKeyboardShortcuts(
    {
      " ": () => {
        void player.togglePlay();

        autoHide.showControls();
      },

      arrowleft: () => {
        player.skip(-5);

        autoHide.showControls();
      },

      arrowright: () => {
        player.skip(5);

        autoHide.showControls();
      },

      arrowup: () => {
        player.changeVolume(Math.min(1, player.volume + 0.1));

        autoHide.showControls();
      },

      arrowdown: () => {
        player.changeVolume(Math.max(0, player.volume - 0.1));

        autoHide.showControls();
      },

      m: () => {
        player.toggleMute();

        autoHide.showControls();
      },
    },
    {
      enabled: canControlVideo,
      allowRepeat: false,
    },
  );

  // ==========================================
  // MOBILE TOUCH GESTURES
  // ==========================================

  function handleSingleTap() {
    if (!canControlVideo) return;

    autoHide.toggleControls();
  }

  function handleDoubleTap(zone: TapZone) {
    if (!canControlVideo) return;

    const video = player.videoRef.current;

    if (!video) return;

    if (zone === "left") {
      if (!Number.isFinite(video.duration)) {
        return;
      }

      player.skip(-10);

      showGestureFeedback("backward", 10);

      return;
    }

    if (zone === "right") {
      if (!Number.isFinite(video.duration)) {
        return;
      }

      player.skip(10);

      showGestureFeedback("forward", 10);

      return;
    }

    if (zone === "center") {
      const wasPlaying = !video.paused && !video.ended;

      if (wasPlaying) {
        player.pause();

        showGestureFeedback("pause");
      } else {
        void player.play().then(() => {
          if (player.videoRef.current === video && !video.paused) {
            showGestureFeedback("play");
          }
        });
      }
    }
  }

  const touchGestures = useTouchGestures({
    enabled: canControlVideo && hasStarted,

    doubleTapDelay: 300,

    onSingleTap: handleSingleTap,

    onDoubleTap: handleDoubleTap,
  });

  // ==========================================
  // MEDIA EVENT HANDLERS
  // ==========================================

  function handleReady() {
    setStatus("ready");

    player.syncState();

    onReady?.();
  }

  function handleError() {
    setStatus("error");

    clearFeedback();

    player.resetState(muted);

    onError?.();
  }

  function handleRetry() {
    setStatus("loading");

    setHasStarted(false);

    clearFeedback();

    decisionTrigger.resetDecisionPoint();

    player.resetState(muted);

    setRetryCount((previous) => previous + 1);

    onRetry?.();
  }

  function handleEnded() {
    player.syncState();

    player.setIsBuffering(false);

    autoHide.clearTimer();

    clearFeedback();

    onEnded?.();
  }

  function handlePlay() {
    setHasStarted(true);

    player.syncState();
  }

  function handlePause() {
    player.syncState();

    player.setIsBuffering(false);
  }

  function handlePlaying() {
    player.setIsBuffering(false);

    player.syncState();
  }

  // ==========================================
  // DECISION TIMESTAMP
  // ==========================================

  function handleTimeUpdate() {
    const video = player.videoRef.current;

    if (!video) return;

    decisionTrigger.checkDecisionPoint(video);

    player.syncState();
  }

  // ==========================================
  // EMPTY MEDIA FALLBACK
  // ==========================================

  if (!media) {
    return (
      <div className="media-player">
        <div className="media-placeholder">
          <strong>SCENARIOFORGE</strong>

          <p>Interactive Experience</p>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      className="media-player"
      data-status={status}
      data-controls-visible={showControls}
      aria-busy={status === "loading" || player.isBuffering}
      onPointerMove={(event) => {
        if (canControlVideo && event.pointerType === "mouse") {
          autoHide.showControls();
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && player.isPlaying) {
          autoHide.hideControls();
        }
      }}
    >
      {/* IMAGE MEDIA */}

      {status !== "error" && media.type === "image" && (
        <img
          key={retryCount}
          className="media-element"
          src={media.url}
          alt={alt}
          draggable={false}
          onLoad={handleReady}
          onError={handleError}
        />
      )}

      {/* VIDEO MEDIA */}

      {status !== "error" && isVideo && (
        <>
          <video
            key={retryCount}
            ref={player.videoRef}
            className={`media-element ${
              canControlVideo ? "media-touch-enabled" : ""
            }`}
            src={media.url}
            autoPlay={autoPlay}
            muted={muted}
            loop={loop}
            controls={false}
            playsInline
            preload="metadata"
            onPointerDown={touchGestures.handlePointerDown}
            onPointerCancel={touchGestures.handlePointerCancel}
            onPointerUp={(event) => {
              if (!canControlVideo) {
                return;
              }

              // First playback must happen
              // directly from user interaction.
              if (!hasStarted) {
                void player.play();

                return;
              }

              // Desktop interaction
              if (event.pointerType === "mouse" && event.button === 0) {
                autoHide.toggleControls();

                return;
              }

              // Mobile interaction
              touchGestures.handlePointerUp(event);
            }}
            onLoadedMetadata={player.syncState}
            onLoadedData={handleReady}
            onDurationChange={player.syncState}
            onTimeUpdate={handleTimeUpdate}
            onSeeked={handleTimeUpdate}
            onVolumeChange={player.syncState}
            onRateChange={player.syncState}
            onPlay={handlePlay}
            onPause={handlePause}
            onPlaying={handlePlaying}
            onWaiting={() => {
              player.setIsBuffering(true);
            }}
            onCanPlay={() => {
              player.setIsBuffering(false);
            }}
            onEnded={handleEnded}
            onError={handleError}
          />

          {/* CENTER PLAY BUTTON */}

          {showCenterPlay && (
            <div className="media-start-overlay">
              <button
                type="button"
                className="media-center-play"
                aria-label="Bắt đầu phát video"
                onClick={() => {
                  void player.play();
                }}
              >
                <Play size={32} fill="currentColor" />
              </button>

              <span className="media-start-label">Nhấn để bắt đầu</span>
            </div>
          )}

          {/* MOBILE GESTURE FEEDBACK */}

          {canControlVideo && feedback && (
            <GestureFeedback
              key={feedback.id}
              action={feedback.action}
              seconds={feedback.seconds}
            />
          )}

          {/* CUSTOM VIDEO CONTROLS */}

          {controls && (
            <div
              className={`video-controls-layer ${
                showControls ? "is-visible" : "is-hidden"
              }`}
              inert={!showControls}
              aria-hidden={!showControls}
              onPointerDown={() => {
                autoHide.showControls();
              }}
              onFocus={() => {
                autoHide.clearTimer();
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  autoHide.showControls();
                }
              }}
            >
              <VideoControls player={player} />
            </div>
          )}
        </>
      )}

      {/* LOADING STATE */}

      {status === "loading" && !showCenterPlay && (
        <div className="media-loading" role="status">
          <div className="media-spinner" />

          <span>Đang tải nội dung...</span>
        </div>
      )}

      {/* BUFFERING STATE */}

      {status === "ready" &&
        isVideo &&
        player.isBuffering &&
        player.isPlaying && (
          <div className="media-buffering" role="status">
            <div className="media-spinner" />

            <span>Đang tải video...</span>
          </div>
        )}

      {/* ERROR STATE */}

      {status === "error" && (
        <div className="media-error" role="alert">
          <strong>Không thể tải media</strong>

          <p>Tài nguyên không tồn tại hoặc không thể truy cập.</p>

          <button
            type="button"
            className="media-retry-button"
            onClick={handleRetry}
          >
            ↻ Thử lại
          </button>
        </div>
      )}
    </div>
  );
}
