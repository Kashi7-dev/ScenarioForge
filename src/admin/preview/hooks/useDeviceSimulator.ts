import { useCallback, useMemo, useState } from "react";

import { SIMULATOR_CONFIG } from "../constants";

import type {
  SimulatorDevice,
  SimulatorOrientation,
  SimulatorViewport,
} from "../types";

// ========================================
// CONFIGURATION
// ========================================

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.1;
const DEFAULT_ZOOM = 1;

// ========================================
// HOOK
// ========================================

export function useDeviceSimulator() {
  const [device, setDevice] = useState<SimulatorDevice>(
    SIMULATOR_CONFIG.DEFAULT_DEVICE,
  );

  const [orientation, setOrientation] = useState<SimulatorOrientation>(
    SIMULATOR_CONFIG.DEFAULT_ORIENTATION,
  );

  const [zoom, setZoom] = useState(DEFAULT_ZOOM);

  // ======================================
  // DEVICE CONFIGURATION
  // ======================================

  const deviceConfig = useMemo(() => {
    return (
      SIMULATOR_CONFIG.DEVICES.find((item) => item.id === device) ??
      SIMULATOR_CONFIG.DEVICES[0]
    );
  }, [device]);

  // ======================================
  // VIEWPORT DIMENSIONS
  // ======================================

  const viewport = useMemo<SimulatorViewport>(() => {
    const isLandscape = orientation === "landscape";

    return {
      device,
      orientation,

      width: isLandscape ? deviceConfig.height : deviceConfig.width,

      height: isLandscape ? deviceConfig.width : deviceConfig.height,
    };
  }, [device, orientation, deviceConfig]);

  // ======================================
  // SELECT DEVICE
  // ======================================

  const selectDevice = useCallback((nextDevice: SimulatorDevice) => {
    setDevice(nextDevice);

    // Reset zoom when changing device.
    setZoom(DEFAULT_ZOOM);

    // Desktop defaults to landscape.
    if (nextDevice === "desktop") {
      setOrientation("landscape");
    }
  }, []);

  // ======================================
  // ORIENTATION
  // ======================================

  const toggleOrientation = useCallback(() => {
    if (device === "desktop") {
      return;
    }

    setOrientation((current) =>
      current === "portrait" ? "landscape" : "portrait",
    );

    setZoom(DEFAULT_ZOOM);
  }, [device]);

  const changeOrientation = useCallback(
    (nextOrientation: SimulatorOrientation) => {
      if (device === "desktop" && nextOrientation === "portrait") {
        return;
      }

      setOrientation(nextOrientation);

      setZoom(DEFAULT_ZOOM);
    },
    [device],
  );

  // ======================================
  // ZOOM
  // ======================================

  const zoomIn = useCallback(() => {
    setZoom((current) =>
      Math.min(MAX_ZOOM, Number((current + ZOOM_STEP).toFixed(2))),
    );
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((current) =>
      Math.max(MIN_ZOOM, Number((current - ZOOM_STEP).toFixed(2))),
    );
  }, []);

  const resetZoom = useCallback(() => {
    setZoom(DEFAULT_ZOOM);
  }, []);

  const setCustomZoom = useCallback((value: number) => {
    if (!Number.isFinite(value)) {
      return;
    }

    setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)));
  }, []);

  // ======================================
  // ZOOM INFORMATION
  // ======================================

  const zoomPercentage = Math.round(zoom * 100);

  const canZoomIn = zoom < MAX_ZOOM;

  const canZoomOut = zoom > MIN_ZOOM;

  const isDefaultZoom = zoom === DEFAULT_ZOOM;

  // ======================================
  // RETURN
  // ======================================

  return {
    device,

    orientation,

    viewport,

    deviceConfig,

    zoom,

    zoomPercentage,

    canZoomIn,

    canZoomOut,

    isDefaultZoom,

    selectDevice,

    toggleOrientation,

    changeOrientation,

    zoomIn,

    zoomOut,

    resetZoom,

    setCustomZoom,
  };
}
