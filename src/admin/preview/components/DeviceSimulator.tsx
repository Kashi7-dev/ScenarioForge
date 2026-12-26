import { useCallback, useEffect, useRef, useState } from "react";

import type { Game } from "../../../types/game";
import type { SimulatorMessage } from "../types";

import { useDeviceSimulator } from "../hooks/useDeviceSimulator";

import DeviceToolbar from "./DeviceToolbar";
import DeviceViewport from "./DeviceViewport";
import ResponsiveInspector from "./ResponsiveInspector";
import ScreenshotToolbar from "./ScreenshotToolbar";
import ResponsiveDiagnostics, {
  type ResponsiveDiagnosticResult,
} from "./ResponsiveDiagnostics";

import { SIMULATOR_CONFIG } from "../constants";

import { Maximize2, Minimize2, Frame } from "lucide-react";

import "../styles/DeviceSimulator.css";

interface DeviceSimulatorProps {
  game: Game;
  onClose: () => void;
}

type SimulatorStatus = "connecting" | "ready" | "error";

export default function DeviceSimulator({
  game,
  onClose,
}: DeviceSimulatorProps) {
  const simulator = useDeviceSimulator();

  const screenshotTargetRef = useRef<HTMLDivElement>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [status, setStatus] = useState<SimulatorStatus>("connecting");

  const [errorMessage, setErrorMessage] = useState("");

  const [showDeviceFrame, setShowDeviceFrame] = useState(true);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const [diagnosticResult, setDiagnosticResult] =
    useState<ResponsiveDiagnosticResult | null>(null);

  const simulatorPanelRef = useRef<HTMLElement | null>(null);

  // ========================================
  // SEND GAME UPDATE
  // ========================================

  const sendGameUpdate = useCallback(() => {
    const iframe = iframeRef.current;

    if (!iframe?.contentWindow) {
      return;
    }

    const message: SimulatorMessage = {
      type: "SIMULATOR_GAME_UPDATE",
      gameId: game.id,
      game,
    };

    iframe.contentWindow.postMessage(message, window.location.origin);
  }, [game]);

  // ========================================
  // IFRAME MESSAGE HANDLER
  // ========================================

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) {
        return;
      }

      if (event.source !== iframeRef.current?.contentWindow) {
        return;
      }

      const message = event.data as SimulatorMessage | undefined;

      if (
        !message ||
        typeof message !== "object" ||
        message.gameId !== game.id
      ) {
        return;
      }

      switch (message.type) {
        case "SIMULATOR_READY": {
          setStatus("ready");
          setErrorMessage("");

          sendGameUpdate();
          break;
        }

        case "SIMULATOR_GAME_RECEIVED": {
          setStatus("ready");
          break;
        }

        case "SIMULATOR_ERROR": {
          setStatus("error");
          setErrorMessage(message.message);
          break;
        }
      }
    };

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [game.id, sendGameUpdate]);

  // ========================================
  // LIVE GAME UPDATE
  // ========================================

  useEffect(() => {
    if (status === "ready") {
      sendGameUpdate();
    }
  }, [game, status, sendGameUpdate]);

  // ========================================
  // RESPONSIVE OVERFLOW DETECTION
  // ========================================

  useEffect(() => {
    if (status !== "ready") {
      return;
    }

    const inspectViewport = () => {
      const iframe = iframeRef.current;

      try {
        const doc = iframe?.contentDocument;

        if (!doc) {
          return;
        }

        const root = doc.documentElement;
        const body = doc.body;

        const documentWidth = Math.max(
          root.scrollWidth,
          body?.scrollWidth ?? 0,
        );

        const documentHeight = Math.max(
          root.scrollHeight,
          body?.scrollHeight ?? 0,
        );

        const viewportWidth = root.clientWidth;
        const viewportHeight = root.clientHeight;

        setDiagnosticResult({
          horizontalOverflow: documentWidth > viewportWidth + 1,
          verticalOverflow: documentHeight > viewportHeight + 1,
          documentWidth,
          documentHeight,
          viewportWidth,
          viewportHeight,
        });
      } catch {
        setDiagnosticResult(null);
      }
    };

    inspectViewport();

    const interval = window.setInterval(inspectViewport, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [status, simulator.viewport.width, simulator.viewport.height, game]);

  // ========================================
  // CONNECTION TIMEOUT
  // ========================================

  useEffect(() => {
    if (status !== "connecting") {
      return;
    }

    const timeout = window.setTimeout(() => {
      setStatus((current) => {
        if (current === "connecting") {
          setErrorMessage(
            "Simulator connection timed out. Please reload the preview.",
          );

          return "error";
        }

        return current;
      });
    }, SIMULATOR_CONFIG.IFRAME_READY_TIMEOUT);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [status]);

  // ========================================
  // ESCAPE KEY
  // ========================================

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // ========================================
  // FULLSCREEN
  // ========================================

  const toggleFullscreen = async () => {
    const panel = simulatorPanelRef.current;

    if (!panel) return;

    try {
      if (!document.fullscreenElement) {
        await panel.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen operation failed:", error);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === simulatorPanelRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // ========================================
  // RENDER
  // ========================================

  return (
    <div
      className="sf-device-simulator-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        ref={simulatorPanelRef}
        className="sf-device-simulator"
        role="dialog"
        aria-modal="true"
        aria-label="Device Simulator"
      >
        {/* HEADER */}

        <header className="sf-device-simulator-header">
          <div className="sf-device-simulator-heading">
            <div className="sf-device-simulator-icon">
              <span>▣</span>
            </div>

            <div>
              <h2>Device Simulator</h2>
              <p>{game.title || "Untitled Game"}</p>
            </div>
          </div>

          <div className="sf-device-simulator-header-right">
            <div
              className={`sf-simulator-status sf-simulator-status-${status}`}
            >
              <span className="sf-simulator-status-dot" />

              {status === "connecting" && "Connecting"}
              {status === "ready" && "Live Preview"}
              {status === "error" && "Connection Error"}
            </div>

            <button
              type="button"
              className="sf-simulator-header-action"
              onClick={() => setShowDeviceFrame((value) => !value)}
              title={
                showDeviceFrame ? "Hide device frame" : "Show device frame"
              }
            >
              <Frame size={17} />
              <span>{showDeviceFrame ? "Hide Frame" : "Show Frame"}</span>
            </button>

            <button
              type="button"
              className="sf-simulator-header-action"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>

            <button
              type="button"
              className="sf-device-simulator-close"
              onClick={onClose}
              aria-label="Close Device Simulator"
            >
              ×
            </button>
          </div>
        </header>

        {/* TOOLBAR */}

        <DeviceToolbar
          device={simulator.device}
          orientation={simulator.orientation}
          width={simulator.viewport.width}
          height={simulator.viewport.height}
          zoomPercentage={simulator.zoomPercentage}
          canZoomIn={simulator.canZoomIn}
          canZoomOut={simulator.canZoomOut}
          selectDevice={simulator.selectDevice}
          changeOrientation={simulator.changeOrientation}
          zoomIn={simulator.zoomIn}
          zoomOut={simulator.zoomOut}
          resetZoom={simulator.resetZoom}
        />

        <ResponsiveInspector
          width={simulator.viewport.width}
          height={simulator.viewport.height}
        />

        <ScreenshotToolbar
          targetRef={screenshotTargetRef}
          deviceName={simulator.deviceConfig.name}
        />

        {/* VIEWPORT */}

        <main className="sf-device-simulator-body">
          <div ref={screenshotTargetRef} className="sf-screenshot-target">
            <DeviceViewport
              gameId={game.id}
              viewport={simulator.viewport}
              zoom={simulator.zoom}
              iframeRef={iframeRef}
              showDeviceFrame={showDeviceFrame}
            />
          </div>
        </main>

        {/* CONNECTION ERROR */}

        {status === "error" && (
          <div className="sf-device-simulator-error">
            <strong>Simulator Error</strong>

            <p>{errorMessage}</p>

            <button
              type="button"
              onClick={() => {
                setStatus("connecting");
                setErrorMessage("");

                if (iframeRef.current) {
                  const src = iframeRef.current.getAttribute("src");
                  if (src) {
                    iframeRef.current.setAttribute("src", src);
                  }
                }
              }}
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* RESPONSIVE DIAGNOSTICS */}

        <ResponsiveDiagnostics
          result={status === "ready" ? diagnosticResult : null}
        />
      </section>
    </div>
  );
}
