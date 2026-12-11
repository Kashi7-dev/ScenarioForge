import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_lib/requireAdmin.js";
import { supabaseAdmin } from "../_lib/supabaseAdmin.js";

const BUCKET_NAME = "scenarioforge-media";

function sanitizeSegment(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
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

    const { gameId, mediaId, contentType, extension } = req.body ?? {};

    if (
      typeof gameId !== "string" ||
      typeof mediaId !== "string" ||
      typeof contentType !== "string" ||
      typeof extension !== "string"
    ) {
      return res.status(400).json({ error: "Invalid upload request." });
    }

    const safeGameId = sanitizeSegment(gameId);
    const safeMediaId = sanitizeSegment(mediaId);
    const safeExtension = extension.toLowerCase().replace(/[^a-z0-9]/g, "");

    if (
      !safeGameId ||
      !safeMediaId ||
      !safeExtension ||
      !/^(image|video)\/[a-z0-9.+-]+$/i.test(contentType)
    ) {
      return res.status(400).json({ error: "Invalid media metadata." });
    }

    const storagePath = `games/${safeGameId}/media/${safeMediaId}.${safeExtension}`;

    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .createSignedUploadUrl(storagePath, { upsert: true });

    if (error || !data?.token) {
      console.error("Signed upload URL creation failed:", error);
      return res.status(500).json({
        error: "Unable to create media upload authorization.",
      });
    }

    const { data: publicData } = supabaseAdmin.storage
      .from(BUCKET_NAME)
      .getPublicUrl(storagePath);

    return res.status(200).json({
      path: storagePath,
      token: data.token,
      publicUrl: publicData.publicUrl,
    });
  } catch (error) {
    console.error("Media upload URL API failed:", error);
    return res.status(500).json({ error: "Unable to prepare media upload." });
  }
}
