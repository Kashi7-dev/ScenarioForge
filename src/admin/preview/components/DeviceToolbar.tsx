import {
  Smartphone,
  Tablet,
  Monitor,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from "lucide-react";

import type { SimulatorDevice, SimulatorOrientation } from "../types";

import "../styles/DeviceToolbar.css";

// ========================================
// PROPS
// ========================================

interface DeviceToolbarProps {
  device: SimulatorDevice;

  orientation: SimulatorOrientation;

  width: number;

  height: number;

  zoomPercentage: number;

  canZoomIn: boolean;

  canZoomOut: boolean;

  selectDevice: (device: SimulatorDevice) => void;

  changeOrientation: (orientation: SimulatorOrientation) => void;

  zoomIn: () => void;

  zoomOut: () => void;

  resetZoom: () => void;
}

// ========================================
// DEVICE OPTIONS
// ========================================

const DEVICE_OPTIONS = [
  {
    id: "mobile" as const,
    label: "Mobile",
    icon: Smartphone,
  },
  {
    id: "mobile-large" as const,
    label: "Mobile Large",
    icon: Smartphone,
  },
  {
    id: "tablet" as const,
    label: "Tablet",
    icon: Tablet,
  },
  {
    id: "desktop" as const,
    label: "Desktop",
    icon: Monitor,
  },
];

// ========================================
// COMPONENT
// ========================================

export default function DeviceToolbar({
  device,
  orientation,
  width,
  height,
  zoomPercentage,
  canZoomIn,
  canZoomOut,
  selectDevice,
  changeOrientation,
  zoomIn,
  zoomOut,
  resetZoom,
}: DeviceToolbarProps) {
  const isDesktop = device === "desktop";

  return (
    <div className="sf-device-toolbar">
      {/* DEVICE SELECTOR */}

      <div
        className="sf-device-selector"
        role="group"
        aria-label="Select preview device"
      >
        {DEVICE_OPTIONS.map((option) => {
          const Icon = option.icon;

          const active = device === option.id;

          return (
            <button
              key={option.id}
              type="button"
              className={`sf-device-option ${active ? "active" : ""}`}
              onClick={() => selectDevice(option.id)}
              aria-pressed={active}
              title={option.label}
            >
              <Icon size={17} />

              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {/* VIEWPORT INFORMATION */}

      <div className="sf-device-dimensions">
        <span className="sf-device-dimension-label">Viewport</span>

        <strong>
          {width} × {height}
        </strong>

        <span className="sf-device-orientation-label">{orientation}</span>
      </div>

      {/* ORIENTATION */}

      <div
        className="sf-device-orientation"
        role="group"
        aria-label="Screen orientation"
      >
        <button
          type="button"
          className={`sf-device-tool-button ${
            orientation === "portrait" ? "active" : ""
          }`}
          onClick={() => changeOrientation("portrait")}
          disabled={isDesktop}
          aria-pressed={orientation === "portrait"}
          title="Portrait"
        >
          <Smartphone size={17} />
          <span>Portrait</span>
        </button>

        <button
          type="button"
          className={`sf-device-tool-button ${
            orientation === "landscape" ? "active" : ""
          }`}
          onClick={() => changeOrientation("landscape")}
          aria-pressed={orientation === "landscape"}
          title="Landscape"
        >
          <RotateCw size={17} />
          <span>Landscape</span>
        </button>
      </div>

      {/* ZOOM CONTROLS */}

      <div className="sf-device-zoom">
        <button
          type="button"
          className="sf-device-tool-button"
          onClick={zoomOut}
          disabled={!canZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut size={17} />
        </button>

        <button
          type="button"
          className="sf-device-zoom-value"
          onClick={resetZoom}
          title="Reset zoom"
        >
          {zoomPercentage}%
        </button>

        <button
          type="button"
          className="sf-device-tool-button"
          onClick={zoomIn}
          disabled={!canZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn size={17} />
        </button>

        <button
          type="button"
          className="sf-device-tool-button sf-device-reset"
          onClick={resetZoom}
          title="Reset zoom"
          aria-label="Reset zoom"
        >
          <Maximize2 size={16} />
        </button>
      </div>
    </div>
  );
}
