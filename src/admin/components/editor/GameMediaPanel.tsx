import { useMemo, useState } from "react";

import {
  Image,
  Film,
  FolderOpen,
  Link2,
  Unlink,
  GitBranch,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Trash2,
} from "lucide-react";

import { Link } from "react-router-dom";

import type { Game } from "../../../types/game";

import { useGameStore } from "../../stores/useGameStore";

import { useMediaStore } from "../../stores/useMediaStore";

import {
  collectMediaReferences,
  getMediaReferencesForAsset,
  getMediaUsageSummary,
  getUnusedMedia,
} from "../../services/mediaReferenceService";

import {
  checkMediaIntegrity,
  syncGameMedia,
  cleanupUnusedMedia,
} from "../../services/mediaLifecycleService";

import ConfirmDialog from "../ConfirmDialog";

import "../../styles/GameManagement.css";
import "../../styles/GameMediaPanel.css";

// ==========================================
// PROPS
// ==========================================

interface GameMediaPanelProps {
  game: Game;
}

// ==========================================
// COMPONENT
// ==========================================

export default function GameMediaPanel({ game }: GameMediaPanelProps) {
  const games = useGameStore((state) => state.games);

  const assets = useMediaStore((state) => state.assets);

  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<string[]>([]);

  const [showIntegrity, setShowIntegrity] = useState(false);

  const [cleanupIds, setCleanupIds] = useState<string[] | null>(null);

  // ========================================
  // DERIVED DATA
  // ========================================

  const summary = useMemo(
    () => getMediaUsageSummary(games, assets),
    [games, assets],
  );

  const unusedAssets = useMemo(
    () => getUnusedMedia(games, assets),
    [games, assets],
  );

  const gameReferences = useMemo(() => collectMediaReferences([game]), [game]);

  const gameAssets = useMemo(
    () =>
      assets.filter(
        (asset) => getMediaReferencesForAsset([game], asset).length > 0,
      ),
    [assets, game],
  );

  const issues = useMemo(
    () => checkMediaIntegrity([game], assets),
    [game, assets],
  );

  // ========================================
  // SYNCHRONIZE
  // ========================================

  async function handleSync() {
    setMessage("");
    setErrors([]);

    try {
      const result = await syncGameMedia(game.id);

      setMessage(
        `Imported ${result.imported} asset(s). Skipped ${result.skipped} reference(s).`,
      );

      setErrors(result.errors);

      setShowIntegrity(true);
    } catch (error) {
      setErrors([
        error instanceof Error
          ? error.message
          : "Media synchronization failed.",
      ]);
    }
  }

  // ========================================
  // CLEANUP
  // ========================================

  async function handleCleanup() {
    if (!cleanupIds) return;

    setMessage("");
    setErrors([]);

    try {
      const result = await cleanupUnusedMedia(cleanupIds);

      setMessage(`Deleted ${result.deleted} unused asset(s).`);

      setErrors(result.errors);
    } catch (error) {
      setErrors([
        error instanceof Error ? error.message : "Media cleanup failed.",
      ]);
    } finally {
      setCleanupIds(null);
    }
  }

  // ========================================
  // SUMMARY CARDS
  // ========================================

  const summaryCards = [
    {
      label: "Workspace Assets",
      value: summary.totalAssets,
      icon: FolderOpen,
    },
    {
      label: "Used Assets",
      value: summary.usedAssets,
      icon: Link2,
    },
    {
      label: "Unused Assets",
      value: summary.unusedAssets,
      icon: Unlink,
    },
    {
      label: "Registered References",
      value: summary.totalReferences,
      icon: GitBranch,
    },
  ];

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="game-media-panel">
      {/* HEADER */}

      <header className="game-media-heading">
        <div>
          <h2>Media Management</h2>

          <p>Manage media references and asset integrity for this game.</p>
        </div>

        <Link to="/admin/media" className="admin-button admin-button-secondary">
          <FolderOpen size={18} />
          Open Media Library
        </Link>
      </header>

      {/* WORKSPACE SUMMARY */}

      <div className="game-media-summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <article key={card.label} className="game-media-summary-card">
              <div>
                <Icon size={20} />

                <span>{card.label}</span>
              </div>

              <strong>{card.value}</strong>
            </article>
          );
        })}
      </div>

      {/* ACTIONS */}

      <div className="game-media-actions">
        <button
          type="button"
          className="admin-button admin-button-primary"
          onClick={handleSync}
        >
          <RefreshCw size={17} />
          Sync Game Media
        </button>

        <button
          type="button"
          className="admin-button admin-button-secondary"
          onClick={() => setShowIntegrity(true)}
        >
          <ShieldCheck size={17} />
          Check Integrity
        </button>
      </div>

      {/* ACTION RESULT */}

      {message && (
        <p className="game-media-success" role="status">
          {message}
        </p>
      )}

      {errors.length > 0 && (
        <div className="game-media-error" role="alert">
          {errors.map((error, index) => (
            <p key={index}>{error}</p>
          ))}
        </div>
      )}

      {/* GAME ASSETS */}

      <section className="game-media-card">
        <h3>Game Media References</h3>

        <p>
          {gameAssets.length} registered asset(s) and {gameReferences.length}{" "}
          media reference(s) in this game.
        </p>

        {gameAssets.length === 0 ? (
          <div className="game-media-empty">
            <Image size={38} />

            <strong>No registered media</strong>

            <span>Assign media or synchronize existing game assets.</span>
          </div>
        ) : (
          <div className="game-media-list">
            {gameAssets.map((asset) => {
              const references = getMediaReferencesForAsset(games, asset);

              return (
                <article key={asset.id} className="game-media-item">
                  <div className="game-media-item-icon">
                    {asset.type === "image" ? (
                      <Image size={24} />
                    ) : (
                      <Film size={24} />
                    )}
                  </div>

                  <div className="game-media-item-info">
                    <strong>{asset.name}</strong>

                    <span>
                      {asset.type}
                      {" · "}
                      {references.length}
                      {" workspace reference(s)"}
                    </span>

                    <details>
                      <summary>View references</summary>

                      {references.map((reference) => (
                        <div
                          key={`${reference.gameId}-${reference.nodeType}-${reference.nodeId}`}
                          className="game-media-reference"
                        >
                          <Link2 size={14} />

                          <div>
                            <strong>{reference.nodeTitle}</strong>

                            <span>
                              {reference.gameTitle}
                              {" · "}
                              {reference.nodeType}
                            </span>
                          </div>
                        </div>
                      ))}
                    </details>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* INTEGRITY REPORT */}

      {showIntegrity && (
        <section className="game-media-card">
          <h3>Media Integrity Report</h3>

          {issues.length === 0 ? (
            <div className="game-media-success">
              <CheckCircle size={20} />
              No media reference issues found.
            </div>
          ) : (
            <div className="game-media-issues">
              {issues.map((issue, index) => (
                <article
                  key={`${issue.code}-${issue.nodeId}-${index}`}
                  className={`game-media-issue ${issue.severity}`}
                >
                  {issue.severity === "error" ? (
                    <AlertCircle size={20} />
                  ) : (
                    <AlertTriangle size={20} />
                  )}

                  <div>
                    <strong>{issue.nodeTitle}</strong>

                    <p>{issue.message}</p>

                    <small>{issue.code}</small>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* UNUSED MEDIA */}

      <section className="game-media-card">
        <h3>Unused Workspace Media</h3>

        <p>
          These assets are not referenced by any scene or ending in any game in
          the current workspace.
        </p>

        {unusedAssets.length === 0 ? (
          <div className="game-media-success">
            <CheckCircle size={19} />
            No unused assets found.
          </div>
        ) : (
          <>
            <div className="game-media-list">
              {unusedAssets.map((asset) => (
                <div key={asset.id} className="game-media-item">
                  <div className="game-media-item-icon">
                    {asset.type === "image" ? (
                      <Image size={22} />
                    ) : (
                      <Film size={22} />
                    )}
                  </div>

                  <div className="game-media-item-info">
                    <strong>{asset.name}</strong>

                    <span>0 references</span>
                  </div>

                  <button
                    type="button"
                    className="admin-icon-button"
                    aria-label={`Delete ${asset.name}`}
                    onClick={() => setCleanupIds([asset.id])}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>

            <p className="game-media-warning">
              Unused assets may be needed for future scenes. Only delete assets
              you no longer need.
            </p>

            <button
              type="button"
              className="admin-button admin-button-secondary"
              onClick={() =>
                setCleanupIds(unusedAssets.map((asset) => asset.id))
              }
            >
              <Trash2 size={17} />
              Delete All Unused Media
            </button>
          </>
        )}
      </section>

      {/* CLEANUP CONFIRMATION */}

      {cleanupIds && (
        <ConfirmDialog
          title="Delete Unused Media?"
          message={`Delete up to ${cleanupIds.length} selected unused asset(s) from the entire workspace? Assets that are now in use will be preserved. This action cannot be undone.`}
          confirmLabel="Delete Media"
          onConfirm={handleCleanup}
          onCancel={() => setCleanupIds(null)}
        />
      )}
    </section>
  );
}
