import { useRef, useState } from "react";

export function useVideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);

  function syncState() {
    const video = videoRef.current;

    if (!video) return;

    setIsPlaying(!video.paused && !video.ended);

    setCurrentTime(Number.isFinite(video.currentTime) ? video.currentTime : 0);

    setDuration(Number.isFinite(video.duration) ? video.duration : 0);

    setVolume(video.volume);
    setIsMuted(video.muted);
    setPlaybackRate(video.playbackRate);
  }

  // ==========================================
  // PLAYBACK
  // ==========================================

  async function play(): Promise<boolean> {
    const video = videoRef.current;

    if (!video) return false;

    try {
      await video.play();

      syncState();

      return true;
    } catch {
      syncState();

      return false;
    }
  }

  function pause() {
    videoRef.current?.pause();
    syncState();
  }

  async function togglePlay() {
    const video = videoRef.current;

    if (!video) return;

    if (video.paused || video.ended) {
      await play();
    } else {
      pause();
    }
  }

  // ==========================================
  // SEEK
  // ==========================================

  function seek(time: number) {
    const video = videoRef.current;

    if (!video || !Number.isFinite(video.duration) || !Number.isFinite(time)) {
      return;
    }

    video.currentTime = Math.max(0, Math.min(time, video.duration));

    syncState();
  }

  function skip(seconds: number) {
    const video = videoRef.current;

    if (!video || !Number.isFinite(seconds)) return;

    seek(video.currentTime + seconds);
  }

  // ==========================================
  // VOLUME
  // ==========================================

  function changeVolume(value: number) {
    const video = videoRef.current;

    if (!video || !Number.isFinite(value)) return;

    const nextVolume = Math.max(0, Math.min(1, value));

    video.volume = nextVolume;
    video.muted = nextVolume === 0;

    syncState();
  }

  function toggleMute() {
    const video = videoRef.current;

    if (!video) return;

    if (video.volume === 0) {
      video.volume = 0.5;
      video.muted = false;
    } else {
      video.muted = !video.muted;
    }

    syncState();
  }

  // ==========================================
  // PLAYBACK RATE
  // ==========================================

  function changePlaybackRate(rate: number) {
    const video = videoRef.current;

    if (!video || !Number.isFinite(rate) || rate < 0.5 || rate > 2) {
      return;
    }

    video.playbackRate = rate;

    syncState();
  }

  // ==========================================
  // RESET
  // ==========================================

  function resetState(muted = true) {
    setIsPlaying(false);
    setIsBuffering(false);

    setCurrentTime(0);
    setDuration(0);

    setVolume(1);
    setIsMuted(muted);

    setPlaybackRate(1);
  }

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
    setIsBuffering,
    resetState,
  };
}
