import { useCallback, useRef, useState } from "react";

export function useVideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);

  // ==========================================
  // STATE SYNCHRONIZATION
  // ==========================================

  const syncState = useCallback(() => {
    const video = videoRef.current;

    if (!video) return;

    setIsPlaying(!video.paused && !video.ended);

    setCurrentTime(Number.isFinite(video.currentTime) ? video.currentTime : 0);

    setDuration(Number.isFinite(video.duration) ? video.duration : 0);

    setVolume(Number.isFinite(video.volume) ? video.volume : 1);

    setIsMuted(video.muted);
    setPlaybackRate(video.playbackRate);
  }, []);

  // ==========================================
  // PLAYBACK
  // ==========================================

  const play = useCallback(async (): Promise<boolean> => {
    const video = videoRef.current;

    if (!video) return false;

    if (!video.paused && !video.ended) {
      syncState();
      return true;
    }

    try {
      await video.play();

      syncState();

      return true;
    } catch (error) {
      syncState();

      if (error instanceof DOMException && error.name === "NotAllowedError") {
        // Browser blocked autoplay.
        // Playback must be started by a user gesture.
        return false;
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        // Playback was interrupted by another media operation.
        return false;
      }

      console.warn("Video playback failed:", error);

      return false;
    }
  }, [syncState]);

  const pause = useCallback(() => {
    videoRef.current?.pause();
    syncState();
  }, [syncState]);

  const togglePlay = useCallback(async () => {
    const video = videoRef.current;

    if (!video) return;

    if (video.paused || video.ended) {
      await play();
    } else {
      pause();
    }
  }, [play, pause]);

  // ==========================================
  // SEEK
  // ==========================================

  const seek = useCallback(
    (time: number) => {
      const video = videoRef.current;

      if (
        !video ||
        !Number.isFinite(video.duration) ||
        !Number.isFinite(time) ||
        video.readyState < HTMLMediaElement.HAVE_METADATA
      ) {
        return;
      }

      const nextTime = Math.max(0, Math.min(time, video.duration));

      try {
        video.currentTime = nextTime;
        syncState();
      } catch (error) {
        console.warn("Unable to seek video:", error);
      }
    },
    [syncState],
  );

  const skip = useCallback(
    (seconds: number) => {
      const video = videoRef.current;

      if (!video || !Number.isFinite(seconds)) return;

      seek(video.currentTime + seconds);
    },
    [seek],
  );

  // ==========================================
  // VOLUME
  // ==========================================

  const changeVolume = useCallback(
    (value: number) => {
      const video = videoRef.current;

      if (!video || !Number.isFinite(value)) return;

      const nextVolume = Math.max(0, Math.min(1, value));

      try {
        video.volume = nextVolume;
        video.muted = nextVolume === 0;
      } catch (error) {
        console.warn("Volume adjustment is unavailable:", error);
      }

      syncState();
    },
    [syncState],
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;

    if (!video) return;

    try {
      if (video.muted || video.volume === 0) {
        video.muted = false;

        if (video.volume === 0) {
          video.volume = 0.5;
        }
      } else {
        video.muted = true;
      }
    } catch (error) {
      console.warn("Unable to toggle mute:", error);
    }

    syncState();
  }, [syncState]);

  // ==========================================
  // PLAYBACK RATE
  // ==========================================

  const changePlaybackRate = useCallback(
    (rate: number) => {
      const video = videoRef.current;

      if (!video || !Number.isFinite(rate) || rate < 0.5 || rate > 2) {
        return;
      }

      video.playbackRate = rate;

      syncState();
    },
    [syncState],
  );

  // ==========================================
  // BUFFERING
  // ==========================================

  const setBuffering = useCallback((value: boolean) => {
    setIsBuffering(value);
  }, []);

  // ==========================================
  // RESET
  // ==========================================

  const resetState = useCallback((muted = true) => {
    const video = videoRef.current;

    video?.pause();

    if (video) {
      try {
        video.muted = muted;
      } catch {
        // Keep the internal state synchronized.
      }
    }

    setIsPlaying(false);
    setIsBuffering(false);

    setCurrentTime(0);
    setDuration(0);

    setVolume(video && Number.isFinite(video.volume) ? video.volume : 1);

    setIsMuted(video?.muted ?? muted);
    setPlaybackRate(video?.playbackRate ?? 1);
  }, []);

  // ==========================================
  // RETURN
  // ==========================================

  return {
    videoRef,

    isPlaying,
    isBuffering,

    currentTime,
    duration,

    volume,
    isMuted,
    playbackRate,

    play,
    pause,
    togglePlay,

    seek,
    skip,

    changeVolume,
    toggleMute,
    changePlaybackRate,

    syncState,
    setIsBuffering: setBuffering,
    resetState,
  };
}
