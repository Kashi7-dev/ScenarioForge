import type { Game } from "../../types/game";
import { supabase } from "../../lib/supabase";

const TABLE = "published_games";

export type PublishedGameStatus = "draft" | "published" | "unpublished";

export interface PublishedGameRecord {
  id: string;
  game_id: string;
  slug: string;
  snapshot: Game;
  status: PublishedGameStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicGameResult {
  game_id: string;
  slug: string;
  snapshot: Game;
  published_at: string | null;
}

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

  return `${normalizedTitle || "scenario"}-${suffix}-${crypto
    .randomUUID()
    .slice(0, 6)}`;
}

function normalizeSlug(slug: string): string {
  const normalized = slug
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!normalized || normalized.length > 100) {
    throw new Error("Invalid game slug.");
  }

  return normalized;
}

function throwIfError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message);
  }
}

export const publishedGameRepository = {
  // ======================================
  // GET ONE GAME BY LOCAL GAME ID
  // ======================================

  async getByGameId(gameId: string): Promise<PublishedGameRecord | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select("*")
      .eq("game_id", gameId)
      .maybeSingle();

    throwIfError(error);

    return data as unknown as PublishedGameRecord | null;
  },

  // ======================================
  // GET ALL ADMIN RECORDS
  // ======================================

  async getAll(): Promise<PublishedGameRecord[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select("*")
      .order("updated_at", { ascending: false });

    throwIfError(error);

    return (data ?? []) as unknown as PublishedGameRecord[];
  },

  // ======================================
  // SAVE SNAPSHOT AS DRAFT
  // ======================================

  async saveDraft(game: Game): Promise<PublishedGameRecord> {
    if (!game.id?.trim()) {
      throw new Error("Game ID is required.");
    }

    if (!game.title?.trim()) {
      throw new Error("Game title is required.");
    }

    const existing = await this.getByGameId(game.id);

    const slug = existing?.slug ?? createSlug(game.title, game.id);

    const snapshot = JSON.parse(JSON.stringify(game)) as Game;

    const { data, error } = await supabase
      .from(TABLE)
      .upsert(
        {
          game_id: game.id,
          slug,
          snapshot,
          status: "draft",
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "game_id",
        },
      )
      .select("*")
      .single();

    throwIfError(error);

    if (!data) {
      throw new Error("Unable to save published game draft.");
    }

    return data as unknown as PublishedGameRecord;
  },

  // ======================================
  // PUBLISH EXISTING SNAPSHOT
  // ======================================

  async publish(gameId: string): Promise<PublishedGameRecord> {
    const { data, error } = await supabase
      .from(TABLE)
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("game_id", gameId)
      .select("*")
      .single();

    throwIfError(error);

    if (!data) {
      throw new Error("Game snapshot not found.");
    }

    return data as unknown as PublishedGameRecord;
  },

  // ======================================
  // UNPUBLISH
  // ======================================

  async unpublish(gameId: string): Promise<void> {
    const { error } = await supabase
      .from(TABLE)
      .update({
        status: "unpublished",
        updated_at: new Date().toISOString(),
      })
      .eq("game_id", gameId);

    throwIfError(error);
  },

  // ======================================
  // GET PUBLIC GAME BY SLUG
  // ======================================

  async getPublishedBySlug(slug: string): Promise<PublicGameResult | null> {
    const normalizedSlug = normalizeSlug(slug);

    const { data, error } = await supabase
      .from(TABLE)
      .select("game_id, slug, snapshot, published_at")
      .eq("slug", normalizedSlug)
      .eq("status", "published")
      .maybeSingle();

    throwIfError(error);

    return data as unknown as PublicGameResult | null;
  },

  // ======================================
  // PUBLISH SNAPSHOT ATOMICALLY
  // ======================================

  async publishSnapshot(game: Game): Promise<PublishedGameRecord> {
    if (!game.id?.trim()) {
      throw new Error("Game ID is required.");
    }

    if (!game.title?.trim()) {
      throw new Error("Game title is required.");
    }

    const existing = await this.getByGameId(game.id);

    const now = new Date().toISOString();

    const snapshot = structuredClone(game);

    const { data, error } = await supabase
      .from(TABLE)
      .upsert(
        {
          game_id: game.id,
          slug: existing?.slug ?? createSlug(game.title, game.id),
          snapshot,
          status: "published",
          published_at: now,
          updated_at: now,
        },
        {
          onConflict: "game_id",
        },
      )
      .select("*")
      .single();

    throwIfError(error);

    if (!data) {
      throw new Error("Unable to publish game snapshot.");
    }

    return data as unknown as PublishedGameRecord;
  },
};
