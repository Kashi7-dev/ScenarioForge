import { useEffect, useState } from "react";

import { publishService } from "../../cloud/services/publishService";
import { publishedGameRepository } from "../../cloud/repositories/publishedGameRepository";
import type { PublishedGameStatus } from "../../cloud/repositories/publishedGameRepository";

interface PublishGameButtonProps {
  gameId: string;
}

export default function PublishGameButton({ gameId }: PublishGameButtonProps) {
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<PublishedGameStatus | null>(null);
  const [slug, setSlug] = useState("");
  const [copied, setCopied] = useState(false);

  const publishedUrl = slug
    ? new URL(
        `/play/${encodeURIComponent(slug)}`,
        window.location.origin,
      ).toString()
    : "";

  useEffect(() => {
    let active = true;

    async function loadPublicationStatus() {
      setLoadingStatus(true);
      setError("");

      try {
        const record = await publishedGameRepository.getByGameId(gameId);

        if (!active) return;

        setStatus(record?.status ?? null);
        setSlug(record?.slug ?? "");
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load publication status.",
        );
      } finally {
        if (active) {
          setLoadingStatus(false);
        }
      }
    }

    void loadPublicationStatus();

    return () => {
      active = false;
    };
  }, [gameId]);

  async function handlePublish() {
    if (loading || loadingStatus) return;

    setLoading(true);
    setError("");
    setCopied(false);

    try {
      const result = await publishService.publishGame(gameId);

      setStatus("published");
      setSlug(result.slug);
    } catch (err) {
      console.error("Publish failed:", err);

      setError(
        err instanceof Error ? err.message : "Unable to publish this game.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleUnpublish() {
    if (loading || loadingStatus) return;

    const confirmed = window.confirm(
      "Unpublish this game? Its public link will stop working.",
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setCopied(false);

    try {
      await publishService.unpublishGame(gameId);
      setStatus("unpublished");
    } catch (err) {
      console.error("Unpublish failed:", err);

      setError(
        err instanceof Error ? err.message : "Unable to unpublish this game.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyLink() {
    if (!publishedUrl) return;

    try {
      await navigator.clipboard.writeText(publishedUrl);
      setCopied(true);
      setError("");
    } catch {
      setError(
        "Could not copy automatically. Select and copy the link manually.",
      );
    }
  }

  const isPublished = status === "published";

  const statusLabel = loadingStatus
    ? "Checking..."
    : isPublished
      ? "Published"
      : status === "unpublished"
        ? "Unpublished"
        : "Draft";

  return (
    <section style={styles.container}>
      <div style={styles.header}>
        <strong>Cloud Publishing</strong>

        <span
          style={{
            ...styles.badge,
            ...(isPublished
              ? styles.publishedBadge
              : status === "unpublished"
                ? styles.unpublishedBadge
                : styles.draftBadge),
          }}
        >
          {statusLabel}
        </span>
      </div>

      <div style={styles.actions}>
        <button
          type="button"
          onClick={handlePublish}
          disabled={loading || loadingStatus || !gameId}
          style={styles.publishButton}
        >
          {loading
            ? "Processing..."
            : isPublished
              ? "Update Publish"
              : "Publish Game"}
        </button>

        {isPublished && (
          <button
            type="button"
            onClick={handleUnpublish}
            disabled={loading || loadingStatus}
            style={styles.unpublishButton}
          >
            Unpublish
          </button>
        )}
      </div>

      {loading && (
        <p style={styles.info}>
          Processing game snapshot and media. Please keep this page open.
        </p>
      )}

      {error && (
        <p role="alert" style={styles.error}>
          {error}
        </p>
      )}

      {isPublished && publishedUrl && (
        <div style={styles.result}>
          <label htmlFor={`published-url-${gameId}`}>Public game URL</label>

          <input
            id={`published-url-${gameId}`}
            readOnly
            value={publishedUrl}
            onFocus={(event) => event.currentTarget.select()}
            style={styles.urlInput}
          />

          <div style={styles.actions}>
            <button
              type="button"
              onClick={handleCopyLink}
              style={styles.copyButton}
            >
              {copied ? "Copied!" : "Copy Link"}
            </button>

            <a
              href={publishedUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.openLink}
            >
              Open Game
            </a>
          </div>
        </div>
      )}

      {status === "unpublished" && (
        <p style={styles.info}>
          This game is currently unavailable to public players. You can publish
          it again whenever it is ready.
        </p>
      )}
    </section>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    minWidth: 260,
    padding: 12,
    border: "1px solid #334155",
    borderRadius: 10,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  badge: {
    padding: "4px 9px",
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 700,
  },
  publishedBadge: {
    color: "#166534",
    background: "#dcfce7",
  },
  unpublishedBadge: {
    color: "#9a3412",
    background: "#ffedd5",
  },
  draftBadge: {
    color: "#475569",
    background: "#e2e8f0",
  },
  actions: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  publishButton: {
    padding: "10px 14px",
    border: 0,
    borderRadius: 7,
    background: "#2563eb",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  },
  unpublishButton: {
    padding: "10px 14px",
    border: "1px solid #dc2626",
    borderRadius: 7,
    background: "transparent",
    color: "#dc2626",
    fontWeight: 600,
    cursor: "pointer",
  },
  info: {
    margin: 0,
    color: "#64748b",
    fontSize: 13,
  },
  error: {
    margin: 0,
    padding: 10,
    borderRadius: 7,
    background: "#fee2e2",
    color: "#991b1b",
    fontSize: 13,
    overflowWrap: "anywhere",
  },
  result: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    paddingTop: 10,
    borderTop: "1px solid #cbd5e1",
  },
  urlInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: 9,
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    background: "#ffffff",
    color: "#0f172a",
  },
  copyButton: {
    padding: "9px 12px",
    border: 0,
    borderRadius: 6,
    background: "#15803d",
    color: "#ffffff",
    fontWeight: 600,
    cursor: "pointer",
  },
  openLink: {
    padding: "9px 12px",
    color: "#2563eb",
    fontWeight: 600,
    textDecoration: "underline",
  },
};
