import { useEffect, useState } from "react";

export type VideoMetadataState =
  | {
      status: "idle" | "loading";
    }
  | {
      status: "ready";
      duration: number;
      width: number;
      height: number;
    }
  | {
      status: "error";
      error: string;
    };

interface MetadataResult {
  url: string;
  state: VideoMetadataState;
}

export default function useVideoMetadata(url?: string): VideoMetadataState {
  const [result, setResult] = useState<MetadataResult | null>(null);

  useEffect(() => {
    if (!url) return;

    let active = true;
    let settled = false;

    const video = document.createElement("video");

    video.preload = "metadata";

    function finish(state: VideoMetadataState) {
      if (!active || settled) return;

      settled = true;

      window.clearTimeout(timeoutId);

      setResult({
        url: url!,
        state,
      });
    }

    function handleLoadedMetadata() {
      const duration = video.duration;

      if (!Number.isFinite(duration) || duration <= 0) {
        finish({
          status: "error",
          error: "Video duration is unavailable or invalid.",
        });

        return;
      }

      finish({
        status: "ready",
        duration,
        width: video.videoWidth,
        height: video.videoHeight,
      });
    }

    function handleError() {
      finish({
        status: "error",
        error: "Unable to load video metadata.",
      });
    }

    const timeoutId = window.setTimeout(() => {
      finish({
        status: "error",
        error: "Video metadata loading timed out.",
      });
    }, 15000);

    video.addEventListener("loadedmetadata", handleLoadedMetadata);

    video.addEventListener("error", handleError);

    video.src = url;
    video.load();

    return () => {
      active = false;

      window.clearTimeout(timeoutId);

      video.removeEventListener("loadedmetadata", handleLoadedMetadata);

      video.removeEventListener("error", handleError);

      video.pause();

      video.removeAttribute("src");

      video.load();
    };
  }, [url]);

  if (!url) {
    return {
      status: "idle",
    };
  }

  if (result?.url !== url) {
    return {
      status: "loading",
    };
  }

  return result.state;
}
