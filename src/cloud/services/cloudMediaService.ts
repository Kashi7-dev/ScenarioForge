import type { Game, GameMedia } from "../../types/game";
import { mediaRepository } from "../../persistence/repositories/mediaRepository";
import { supabase } from "../../lib/supabase";

const BUCKET_NAME = "scenarioforge-media";

type MediaRecord = NonNullable<
  Awaited<ReturnType<typeof mediaRepository.getById>>
>;

interface PreparedGameResult {
  snapshot: Game;
  uploadedMediaCount: number;
}

interface SignedUploadResponse {
  path: string;
  token: string;
  publicUrl: string;
}

function sanitizePathSegment(value: string): string {
  const sanitized = value
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!sanitized) {
    throw new Error("Invalid media storage path.");
  }

  return sanitized;
}

function getFileExtension(mimeType: string): string {
  const knownExtensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/svg+xml": "svg",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
  };

  return knownExtensions[mimeType.toLowerCase()] ?? "bin";
}

function resolveContentType(record: MediaRecord): string {
  const blobType = record.blob?.type?.split(";")[0].trim();
  const assetType = record.asset.mimeType;
  const contentType = blobType || assetType;

  if (!contentType) {
    throw new Error(`Missing MIME type for media: ${record.id}`);
  }

  const expectedPrefix = record.asset.type === "image" ? "image/" : "video/";

  if (!contentType.toLowerCase().startsWith(expectedPrefix)) {
    throw new Error(`Invalid media MIME type for ${record.id}: ${contentType}`);
  }

  return contentType;
}

function validatePublicUrl(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label}: media URL is empty or missing.`);
  }

  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${label}: invalid media URL.`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`${label}: media URL must use HTTP or HTTPS.`);
  }

  return parsed.toString();
}
function resolveGameMediaUrl(value: string, label: string): string {
  if (!value.trim()) {
    throw new Error(`${label}: media URL is empty or missing.`);
  }

  // Resolve same-origin relative paths.
  if (value.startsWith("/") && !value.startsWith("//")) {
    const absoluteUrl = new URL(value, window.location.origin);

    return validatePublicUrl(absoluteUrl.toString(), label);
  }

  // Absolute HTTP/HTTPS URLs.
  return validatePublicUrl(value, label);
}

async function getAccessToken(): Promise<string> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.access_token) {
    throw new Error("Your Admin session has expired. Please sign in again.");
  }

  return session.access_token;
}

async function uploadLocalMedia(
  gameId: string,
  mediaId: string,
  record: MediaRecord,
): Promise<string> {
  if (record.asset.source !== "local") {
    throw new Error(`Media ${mediaId} is not a local asset.`);
  }

  if (!(record.blob instanceof Blob) || record.blob.size === 0) {
    throw new Error(`Media ${mediaId} has no valid Blob.`);
  }

  const contentType = resolveContentType(record);
  const extension = getFileExtension(contentType);

  const safeGameId = sanitizePathSegment(gameId);
  const safeMediaId = sanitizePathSegment(mediaId);

  const expectedPath = `games/${safeGameId}/media/${safeMediaId}.${extension}`;

  const accessToken = await getAccessToken();

  const response = await fetch("/api/admin/media-upload-url", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      gameId,
      mediaId,
      contentType,
      extension,
    }),
  });

  const result = (await response.json()) as
    | SignedUploadResponse
    | { error: string };

  if (!response.ok) {
    throw new Error(
      "error" in result ? result.error : "Unable to authorize media upload.",
    );
  }

  if (
    !("token" in result) ||
    !result.token ||
    result.path !== expectedPath ||
    !result.publicUrl
  ) {
    throw new Error("Invalid signed upload response.");
  }

  const publicUrl = validatePublicUrl(
    result.publicUrl,
    `Uploaded media ${mediaId}`,
  );

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .uploadToSignedUrl(result.path, result.token, record.blob, {
      contentType,
      cacheControl: "3600",
    });

  if (uploadError) {
    throw new Error(
      `Unable to upload media ${mediaId}: ${uploadError.message}`,
    );
  }

  return publicUrl;
}

export const cloudMediaService = {
  async prepareGameForPublishing(game: Game): Promise<PreparedGameResult> {
    if (!game.id?.trim()) {
      throw new Error("Game ID is required.");
    }

    const snapshot = structuredClone(game);
    const uploadedUrls = new Map<string, string>();
    let uploadedMediaCount = 0;

    async function prepareMedia(
      media: GameMedia | undefined,
      location: string,
    ): Promise<void> {
      if (!media) return;
      console.log("[Publish Media Diagnostic]", {
        location,
        mediaId: media.mediaId ?? null,
        url: media.url,
        urlType:
          typeof media.url !== "string"
            ? "invalid-type"
            : media.url.startsWith("blob:")
              ? "blob"
              : media.url.startsWith("data:")
                ? "data"
                : /^https?:\/\//i.test(media.url)
                  ? "http"
                  : media.url.startsWith("/")
                    ? "relative"
                    : "other",
      });
      if (typeof media.url !== "string") {
        throw new Error(`${location}: media URL is missing.`);
      }
      console.log("[Publish Media Diagnostic]", {
        location,
        mediaId: media.mediaId ?? null,
        url: media.url,
        urlType: media.url?.startsWith("blob:")
          ? "blob"
          : media.url?.startsWith("data:")
            ? "data"
            : /^https?:\/\//i.test(media.url)
              ? "http"
              : media.url?.startsWith("/")
                ? "relative"
                : "other",
      });
      if (!media.mediaId) {
        if (/^(blob:|data:)/i.test(media.url)) {
          throw new Error(
            `${location}: local media reference is missing mediaId.`,
          );
        }

        media.url = resolveGameMediaUrl(media.url, location);
        return;
      }

      const mediaId = media.mediaId;
      const cachedUrl = uploadedUrls.get(mediaId);

      if (cachedUrl) {
        media.url = cachedUrl;
        return;
      }

      const record = await mediaRepository.getById(mediaId);

      if (!record) {
        throw new Error(
          `${location}: Media Library asset not found (${mediaId}).`,
        );
      }

      if (record.asset.source === "local") {
        const publicUrl = await uploadLocalMedia(game.id, mediaId, record);

        uploadedUrls.set(mediaId, publicUrl);
        media.url = publicUrl;
        uploadedMediaCount += 1;
        return;
      }

      const remoteUrl = validatePublicUrl(
        record.asset.url,
        `${location} remote media ${mediaId}`,
      );

      uploadedUrls.set(mediaId, remoteUrl);
      media.url = remoteUrl;
    }

    for (const scene of snapshot.scenes) {
      await prepareMedia(scene.media, `Scene ${scene.id}`);
    }

    for (const ending of snapshot.endings) {
      await prepareMedia(ending.media, `Ending ${ending.id}`);
    }

    return {
      snapshot,
      uploadedMediaCount,
    };
  },
};
