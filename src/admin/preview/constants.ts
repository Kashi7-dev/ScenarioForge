import type { PreviewOptions, SimulatorDeviceConfig } from "./types";

// ========================================
// PREVIEW CONFIGURATION
// ========================================

export const DEFAULT_PREVIEW_OPTIONS: Readonly<PreviewOptions> = {
  mode: "draft",
};

export const PREVIEW_CONFIG = {
  SESSION_ID_PREFIX: "preview-",

  SNAPSHOT_ID_PREFIX: "snapshot-",
} as const;

// ========================================
// DEVICE SIMULATOR CONFIGURATION
// ========================================

export const SIMULATOR_CONFIG = {
  IFRAME_READY_TIMEOUT: 10000,

  MESSAGE_DEBOUNCE: 150,

  DEFAULT_DEVICE: "mobile",

  DEFAULT_ORIENTATION: "portrait",

  DEVICES: [
    {
      id: "mobile",
      name: "Mobile",
      width: 390,
      height: 844,
    },
    {
      id: "mobile-large",
      name: "Mobile Large",
      width: 430,
      height: 932,
    },
    {
      id: "tablet",
      name: "Tablet",
      width: 768,
      height: 1024,
    },
    {
      id: "desktop",
      name: "Desktop",
      width: 1440,
      height: 900,
    },
  ] satisfies SimulatorDeviceConfig[],
} as const;
