import type { PreviewOptions } from "./types";

export const DEFAULT_PREVIEW_OPTIONS: Readonly<PreviewOptions> = {
  mode: "draft",
};

export const PREVIEW_CONFIG = {
  SESSION_ID_PREFIX: "preview-",

  SNAPSHOT_ID_PREFIX: "snapshot-",
} as const;
