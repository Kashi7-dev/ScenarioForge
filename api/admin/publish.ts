import type { VercelRequest, VercelResponse } from "@vercel/node";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "../_lib/requireAdmin.js";
import { supabaseAdmin } from "../_lib/supabaseAdmin.js";

const TABLE = "published_games";

function createSlug(title: string, gameId: string): string {
  const normalizedTitle = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 45);

  const suffix = gameId
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-6)
    .toLowerCase();

  return `${normalizedTitle || "scenario"}-${suffix}-${randomUUID().slice(0, 6)}`;
}

interface RawMediaDisplay {
  fit?: unknown;
  positionX?: unknown;
  positionY?: unknown;
  zoom?: unknown;
}

interface RawMedia {
  url?: unknown;
  mediaId?: unknown;
  display?: RawMediaDisplay;
}

interface RawChoice {
  nextSceneId?: unknown;
}

interface RawScene {
  id?: unknown;
  choices?: unknown;
  media?: RawMedia;
}

interface RawEnding {
  id?: unknown;
  media?: RawMedia;
}

interface RawSnapshot {
  id?: unknown;
  title?: unknown;
  displayMode?: unknown;
  startSceneId?: unknown;
  scenes?: unknown;
  endings?: unknown;
  stats?: unknown;
}

function validateSnapshot(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return "Invalid game snapshot.";
  }

  const snapshot = value as RawSnapshot;

  if (
    typeof snapshot.id !== "string" ||
    !snapshot.id.trim() ||
    typeof snapshot.title !== "string" ||
    !snapshot.title.trim()
  ) {
    return "Game ID and title are required.";
  }
  if (
    snapshot.displayMode !== undefined &&
    snapshot.displayMode !== "portrait" &&
    snapshot.displayMode !== "landscape"
  ) {
    return "Invalid game display mode.";
  }

  if (
    !Array.isArray(snapshot.scenes) ||
    snapshot.scenes.length === 0 ||
    !Array.isArray(snapshot.endings) ||
    !Array.isArray(snapshot.stats)
  ) {
    return "Game structure is invalid.";
  }

  const scenes = snapshot.scenes as RawScene[];
  const endings = snapshot.endings as RawEnding[];

  const sceneIds = new Set(
    scenes.map((scene) => scene?.id).filter((id): id is string => typeof id === "string" && id.length > 0),
  );

  if (typeof snapshot.startSceneId !== "string" || !sceneIds.has(snapshot.startSceneId)) {
    return "Game start scene does not exist.";
  }

  for (const scene of scenes) {
    if (
      !scene ||
      typeof scene.id !== "string" ||
      !Array.isArray(scene.choices)
    ) {
      return "Invalid scene structure.";
    }

    for (const rawChoice of scene.choices as RawChoice[]) {
      const destination = rawChoice?.nextSceneId;
      const endingExists = endings.some(
        (ending) => ending?.id === destination,
      );

      if (
        typeof destination !== "string" ||
        (!sceneIds.has(destination) && !endingExists)
      ) {
        return "A choice points to an unknown destination.";
      }
    }
  }

  const serialized = JSON.stringify(snapshot);

  if (serialized.includes("blob:") || serialized.includes("data:")) {
    return "Snapshot contains a local or embedded media URL.";
  }

  const mediaItems = [
    ...scenes.map((scene) => scene?.media),
    ...endings.map((ending) => ending?.media),
  ].filter((item): item is RawMedia => Boolean(item));

  for (const media of mediaItems) {
    if (
      !media ||
      typeof media.url !== "string" ||
      !/^https?:\/\/\S+$/i.test(media.url)
    ) {
      console.error("Invalid media found in snapshot:", {
        mediaId: media?.mediaId,
        url: media?.url,
      });

      return `Snapshot contains an invalid media URL (mediaId: ${
        media?.mediaId ?? "unknown"
      }).`;
    }

    const displayError = validateMediaDisplay(media);

    if (displayError) {
      return displayError;
    }
  }
  return null;
}
function validateMediaDisplay(media: RawMedia): string | null {
  if (!media?.display) return null;

  const display = media.display;

  if (
    display.fit !== undefined &&
    display.fit !== "cover" &&
    display.fit !== "contain"
  ) {
    return "Invalid media fit mode.";
  }

  if (
    display.positionX !== undefined &&
    (typeof display.positionX !== "number" ||
      !Number.isFinite(display.positionX) ||
      display.positionX < 0 ||
      display.positionX > 100)
  ) {
    return "Invalid media horizontal position.";
  }

  if (
    display.positionY !== undefined &&
    (typeof display.positionY !== "number" ||
      !Number.isFinite(display.positionY) ||
      display.positionY < 0 ||
      display.positionY > 100)
  ) {
    return "Invalid media vertical position.";
  }

  if (
    display.zoom !== undefined &&
    (typeof display.zoom !== "number" ||
      !Number.isFinite(display.zoom) ||
      display.zoom < 1 ||
      display.zoom > 2)
  ) {
    return "Invalid media zoom value.";
  }

  return null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store, private");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    const snapshot = req.body?.snapshot;
    const validationError = validateSnapshot(snapshot);

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const serialized = JSON.stringify(snapshot);

    if (Buffer.byteLength(serialized, "utf8") > 4_000_000) {
      return res.status(413).json({ error: "Game snapshot is too large." });
    }

    const { data: existing, error: lookupError } = await supabaseAdmin
      .from(TABLE)
      .select("slug")
      .eq("game_id", snapshot.id)
      .maybeSingle();

    if (lookupError) {
      console.error("Published game lookup failed:", lookupError);
      return res.status(500).json({ error: "Unable to load publish record." });
    }

    const now = new Date().toISOString();

    const { data, error } = await supabaseAdmin
      .from(TABLE)
      .upsert(
        {
          game_id: snapshot.id,
          slug: existing?.slug ?? createSlug(snapshot.title, snapshot.id),
          snapshot,
          status: "published",
          published_at: now,
          updated_at: now,
        },
        { onConflict: "game_id" },
      )
      .select("game_id, slug, published_at, status")
      .single();

    if (error || !data) {
      console.error("Publish snapshot failed:", error);
      return res
        .status(500)
        .json({ error: "Unable to publish game snapshot." });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error("Publish API failed:", error);
    return res.status(500).json({ error: "Unable to publish game." });
  }
}
