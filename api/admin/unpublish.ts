import type { VercelRequest, VercelResponse } from "@vercel/node";

import { requireAdmin } from "../_lib/requireAdmin.js";
import { supabaseAdmin } from "../_lib/supabaseAdmin.js";

const TABLE = "published_games";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store, private");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");

    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

  try {
    // 1. Authenticate Admin
    const admin = await requireAdmin(req, res);

    if (!admin) {
      return;
    }

    // 2. Validate request
    const gameId = req.body?.gameId;

    if (typeof gameId !== "string" || !gameId.trim()) {
      return res.status(400).json({
        error: "Game ID is required.",
      });
    }

    // 3. Check existing published game
    const { data: existing, error: lookupError } = await supabaseAdmin
      .from(TABLE)
      .select("game_id, status")
      .eq("game_id", gameId)
      .maybeSingle();

    if (lookupError) {
      console.error("Unpublish lookup failed:", lookupError);

      return res.status(500).json({
        error: "Unable to load publish record.",
      });
    }

    if (!existing) {
      return res.status(404).json({
        error: "Published game not found.",
      });
    }

    if (existing.status !== "published") {
      return res.status(409).json({
        error: "Game is not currently published.",
      });
    }

    // 4. Update publication status
    const { data, error } = await supabaseAdmin
      .from(TABLE)
      .update({
        status: "unpublished",
        updated_at: new Date().toISOString(),
      })
      .eq("game_id", gameId)
      .eq("status", "published")
      .select("game_id, slug, status, updated_at")
      .single();

    if (error || !data) {
      console.error("Unpublish update failed:", error);

      return res.status(500).json({
        error: "Unable to unpublish game.",
      });
    }

    // 5. Return result
    return res.status(200).json({
      game_id: data.game_id,
      slug: data.slug,
      status: data.status,
      updated_at: data.updated_at,
    });
  } catch (error) {
    console.error("Unpublish API failed:", error);

    return res.status(500).json({
      error: "Unable to unpublish game.",
    });
  }
}
