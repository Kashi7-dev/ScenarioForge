import type { PreviewMode } from "./types";

export interface PreviewNavigationOptions {
  mode?: PreviewMode;

  startSceneId?: string;

  autoStart?: boolean;

  returnTo?: "editor" | "games";
}

export interface PreviewRouteOptions {
  mode: PreviewMode;

  startSceneId: string;

  autoStart: boolean;

  returnTo: "editor" | "games";
}

// ==========================================
// BUILD PREVIEW URL
// ==========================================

export function buildPreviewUrl(
  gameId: string,
  options: PreviewNavigationOptions = {},
): string {
  const params = new URLSearchParams();

  params.set("mode", options.mode ?? "draft");

  if (options.startSceneId) {
    params.set("scene", options.startSceneId);
  }

  if (options.autoStart) {
    params.set("autoStart", "1");
  }

  params.set("returnTo", options.returnTo ?? "editor");

  return (
    `/admin/games/` +
    `${encodeURIComponent(gameId)}/preview?` +
    params.toString()
  );
}

// ==========================================
// READ PREVIEW URL
// ==========================================

export function readPreviewOptions(
  params: URLSearchParams,
): PreviewRouteOptions {
  return {
    mode: params.get("mode") === "validated" ? "validated" : "draft",

    startSceneId: params.get("scene") ?? "",

    autoStart: params.get("autoStart") === "1",

    returnTo: params.get("returnTo") === "games" ? "games" : "editor",
  };
}

// ==========================================
// RETURN NAVIGATION
// ==========================================

export function buildPreviewReturnUrl(
  gameId: string,
  returnTo: "editor" | "games",
): string {
  if (returnTo === "games") {
    return "/admin/games";
  }

  return `/admin/games/` + encodeURIComponent(gameId);
}
