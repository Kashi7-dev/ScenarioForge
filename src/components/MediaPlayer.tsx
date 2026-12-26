import { useState, useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useFullscreen } from "../hooks/useFullscreen";
import { Play } from "lucide-react";
import "../styles/AdaptiveGameStage.css";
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

  const readyNotifiedRef = useRef(false);

  // ==========================================
  // CUSTOM HOOKS
  // ==========================================

  const { videoRef, ...playerControls } = useVideoPlayer();

  const {
    containerRef,
    isFullscreen,
    isImmersive,
    isExpanded,
    toggleFullscreen,
  } = useFullscreen<HTMLDivElement>(videoRef);

  const autoHide = useAutoHideControls(playerControls.isPlaying, 3000);

  const decisionTrigger = useDecisionTrigger({
    timestamp: decisionTimestamp,
    onReached: onDecisionReached,
  });

  // ==========================================
  // DERIVED VARIABLES
  // ==========================================

  const isVideo = media?.type === "video";

  const canControlVideo = isVideo && controls && status !== "error";

  const showCenterPlay =
    canControlVideo &&
    status === "ready" &&
    !playerControls.isPlaying &&
    !hasStarted;

  const showControls =
    canControlVideo && (autoHide.visible || !playerControls.isPlaying);

  // ==========================================
  // MEDIA DISPLAY CONFIGURATION
  // ==========================================

  const display = media?.display;

  const positionX = Math.min(100, Math.max(0, display?.positionX ?? 50));

  const positionY = Math.min(100, Math.max(0, display?.positionY ?? 50));

  const zoom = Math.min(2, Math.max(1, display?.zoom ?? 1));

  const mediaStyle: CSSProperties = {
    boxSizing: "border-box",

    ...(display?.fit ? { objectFit: display.fit } : {}),

    objectPosition: `${positionX}% ${positionY}%`,

    ...(zoom > 1
      ? {
          transform: `scale(${zoom})`,
          transformOrigin: `${positionX}% ${positionY}%`,
        }
      : {}),
  };

  // ==========================================
  // FEEDBACK CLEANUP
  // ==========================================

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

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
    };
  }, []);

  // ==========================================
  // KEYBOARD CONTROLS
  // ==========================================

  useKeyboardShortcuts(
    {
      " ": () => {
        void playerControls.togglePlay();
        autoHide.showControls();
      },

      arrowleft: () => {
        playerControls.skip(-5);
        autoHide.showControls();
      },

      arrowright: () => {
        playerControls.skip(5);
        autoHide.showControls();
      },

      arrowup: () => {
        playerControls.changeVolume(Math.min(1, playerControls.volume + 0.1));

        autoHide.showControls();
      },

      arrowdown: () => {
        playerControls.changeVolume(Math.max(0, playerControls.volume - 0.1));

        autoHide.showControls();
      },

      m: () => {
        playerControls.toggleMute();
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
    if (!canControlVideo || !hasStarted) return;

    autoHide.toggleControls();
  }

  function handleDoubleTap(zone: TapZone) {
    if (!canControlVideo || !hasStarted) return;

    const video = videoRef.current;

    if (!video) return;

    if (zone === "left") {
      if (!Number.isFinite(video.duration)) return;

      playerControls.skip(-10);

      showGestureFeedback("backward", 10);

      autoHide.showControls();

      return;
    }

    if (zone === "right") {
      if (!Number.isFinite(video.duration)) return;

      playerControls.skip(10);

      showGestureFeedback("forward", 10);

      autoHide.showControls();

      return;
    }

    if (zone === "center") {
      const wasPlaying = !video.paused && !video.ended;

      if (wasPlaying) {
        playerControls.pause();

        showGestureFeedback("pause");
      } else {
        void playerControls.play().then((success) => {
          if (success) {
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
    if (readyNotifiedRef.current) return;

    readyNotifiedRef.current = true;

    setStatus("ready");

    playerControls.syncState();

    onReady?.();
  }

  function handleError() {
    setStatus("error");

    readyNotifiedRef.current = false;

    clearFeedback();

    playerControls.resetState(muted);

    onError?.();
  }

  function handleRetry() {
    setStatus("loading");

    readyNotifiedRef.current = false;

    setHasStarted(false);

    clearFeedback();

    decisionTrigger.resetDecisionPoint();

    playerControls.resetState(muted);

    setRetryCount((previous) => previous + 1);

    onRetry?.();
  }

  function handleEnded() {
    playerControls.syncState();

    playerControls.setIsBuffering(false);

    autoHide.clearTimer();

    clearFeedback();

    onEnded?.();
  }

  function handlePlay() {
    setHasStarted(true);

    playerControls.syncState();
  }

  function handlePause() {
    playerControls.syncState();

    playerControls.setIsBuffering(false);
  }

  function handlePlaying() {
    setHasStarted(true);

    playerControls.setIsBuffering(false);

    playerControls.syncState();
  }

  function handleWaiting() {
    playerControls.setIsBuffering(true);
  }

  function handleCanPlay() {
    playerControls.setIsBuffering(false);
  }

  // ==========================================
  // DECISION TIMESTAMP
  // ==========================================

  function handleTimeUpdate() {
    const video = videoRef.current;

    if (!video) return;

    decisionTrigger.checkDecisionPoint(video);

    playerControls.syncState();
  }

  // ==========================================
  // FIRST PLAYBACK
  // ==========================================

  async function handleStartPlayback() {
    const success = await playerControls.play();

    if (success) {
      setHasStarted(true);
      autoHide.showControls();
    }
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
      ref={containerRef}
      className={`media-player ${isExpanded ? "is-expanded" : ""}`}
      data-media-type={media?.type ?? "empty"}
      data-orientation={
        typeof window !== "undefined" &&
        window.matchMedia("(orientation: landscape)").matches
          ? "landscape"
          : "portrait"
      }
      data-fullscreen={isFullscreen}
      data-immersive={isImmersive}
      data-status={status}
      data-controls-visible={showControls}
      aria-busy={status === "loading" || playerControls.isBuffering}
      onPointerMove={(event) => {
        if (canControlVideo && event.pointerType === "mouse") {
          autoHide.showControls();
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && playerControls.isPlaying) {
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
          style={mediaStyle}
          onLoad={handleReady}
          onError={handleError}
        />
      )}

      {/* VIDEO MEDIA */}

      {status !== "error" && isVideo && (
        <>
          <video
            key={retryCount}
            ref={videoRef}
            className={`media-element ${
              canControlVideo ? "media-touch-enabled" : ""
            }`}
            src={media.url}
            style={mediaStyle}
            autoPlay={autoPlay}
            muted={muted}
            loop={loop}
            controls={false}
            playsInline
            preload="metadata"
            disablePictureInPicture
            onPointerDown={touchGestures.handlePointerDown}
            onPointerCancel={touchGestures.handlePointerCancel}
            onPointerUp={(event) => {
              if (!canControlVideo) return;

              // First playback must be triggered
              // directly by the user's interaction.

              if (!hasStarted) {
                void handleStartPlayback();
                return;
              }

              // Desktop interaction.

              if (event.pointerType === "mouse" && event.button === 0) {
                autoHide.toggleControls();
                return;
              }

              // Mobile interaction.

              touchGestures.handlePointerUp(event);
            }}
            onLoadedMetadata={playerControls.syncState}
            onLoadedData={handleReady}
            onDurationChange={playerControls.syncState}
            onTimeUpdate={handleTimeUpdate}
            onSeeked={handleTimeUpdate}
            onVolumeChange={playerControls.syncState}
            onRateChange={playerControls.syncState}
            onPlay={handlePlay}
            onPause={handlePause}
            onPlaying={handlePlaying}
            onWaiting={handleWaiting}
            onStalled={handleWaiting}
            onCanPlay={handleCanPlay}
            onCanPlayThrough={handleCanPlay}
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
                  void handleStartPlayback();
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
              <VideoControls
                player={playerControls}
                isFullscreen={isExpanded}
                onToggleFullscreen={toggleFullscreen}
              />
            </div>
          )}
        </>
      )}

      {/* LOADING STATE */}

      {status === "loading" && (
        <div className="media-loading" role="status">
          <div className="media-spinner" />

          <span>Đang tải nội dung...</span>
        </div>
      )}

      {/* BUFFERING STATE */}

      {status === "ready" &&
        isVideo &&
        playerControls.isBuffering &&
        playerControls.isPlaying && (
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
