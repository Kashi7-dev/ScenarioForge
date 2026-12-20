import type { RefObject } from "react";
import type { SimulatorViewport } from "../types";

import "../styles/DeviceViewport.css";

interface DeviceViewportProps {
  gameId: string;
  viewport: SimulatorViewport;
  zoom: number;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  showDeviceFrame: boolean;
}

export default function DeviceViewport({
  gameId,
  viewport,
  zoom,
  iframeRef,
  showDeviceFrame,
}: DeviceViewportProps) {
  const { width, height, device, orientation } = viewport;

  const bezel = showDeviceFrame ? (device === "tablet" ? 9 : 7) : 0;

  const previewUrl = `/admin/games/${encodeURIComponent(gameId)}/preview?simulator=1`;

  return (
    <div className="sf-device-viewport-container">
      <div className="sf-device-viewport-info">
        <span>{device.toUpperCase()}</span>
        <span>
          {width} × {height}
        </span>
        <span>{orientation.toUpperCase()}</span>
      </div>

      <div
        className={`sf-device-frame ${
          showDeviceFrame
            ? `sf-device-frame-${device}`
            : "sf-device-frame-clean"
        }`}
        style={{
          width: `${width * zoom + bezel * 2}px`,
          height: `${height * zoom + bezel * 2}px`,
          padding: `${bezel}px`,
        }}
      >
        <div
          className="sf-device-screen-wrapper"
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: `scale(${zoom})`,
          }}
        >
          <iframe
            ref={iframeRef}
            key={gameId}
            src={previewUrl}
            title="ScenarioForge Device Simulator"
            className="sf-device-iframe"
            width={width}
            height={height}
            allow="fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </div>
    </div>
  );
}
