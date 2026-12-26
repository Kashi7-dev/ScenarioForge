import { useState } from "react";

import {
  Camera,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import {
  captureScreenshot,
  downloadScreenshot,
} from "../services/screenshotService";

import "../styles/ScreenshotToolbar.css";

interface ScreenshotToolbarProps {
  targetRef: React.RefObject<HTMLElement | null>;
  deviceName: string;
}

export default function ScreenshotToolbar({
  targetRef,
  deviceName,
}: ScreenshotToolbarProps) {
  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [capturedFilename, setCapturedFilename] = useState<string | null>(null);

  function buildFilename() {
    return `scenarioforge-${deviceName.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}.png`;
  }

  async function handleCapture() {
    const target = targetRef.current;

    if (!target) {
      setError("Screenshot target not found.");
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const filename = buildFilename();
      const result = await captureScreenshot(target, {
        filename,
        pixelRatio: 2,
      });

      if (!result.success || !result.dataUrl) {
        setError(result.error ?? "Screenshot failed.");
        return;
      }

      setScreenshot(result.dataUrl);
      setCapturedFilename(filename);
      setMessage("Screenshot captured successfully.");
    } finally {
      setLoading(false);
    }
  }

  function handleDownload() {
    if (!screenshot) return;

    downloadScreenshot(screenshot, capturedFilename ?? buildFilename());
  }

  return (
    <div className="sf-screenshot-toolbar">
      <button
        type="button"
        className="sf-screenshot-button"
        onClick={handleCapture}
        disabled={loading}
      >
        {loading ? (
          <Loader2 size={17} className="sf-screenshot-spinner" />
        ) : (
          <Camera size={17} />
        )}

        {loading ? "Capturing..." : "Capture Screenshot"}
      </button>

      {screenshot && (
        <button
          type="button"
          className="sf-screenshot-download"
          onClick={handleDownload}
        >
          <Download size={17} />
          Download PNG
        </button>
      )}

      {message && (
        <span className="sf-screenshot-success" role="status">
          <CheckCircle2 size={16} />
          {message}
        </span>
      )}

      {error && (
        <span className="sf-screenshot-error" role="alert">
          <AlertTriangle size={16} />
          {error}
        </span>
      )}
    </div>
  );
}
