import { useState } from "react";

import {
  Image,
  Film,
  FolderOpen,
  UploadCloud,
  Upload,
  Link,
  AlertCircle,
} from "lucide-react";

import type { MediaAsset, MediaFilter } from "../../types/media";

import { useMediaStore } from "../../stores/useMediaStore";

import { useGameStore } from "../../stores/useGameStore";

import ConfirmDialog from "../ConfirmDialog";

import MediaGrid from "./MediaGrid";

import MediaToolbar from "./MediaToolbar";

import {
  MediaUploadDialog,
  MediaUrlDialog,
  MediaRenameDialog,
  MediaPreviewDialog,
} from "./MediaDialogs";

import "../../styles/GameManagement.css";
import "../../styles/MediaLibrary.css";
import { getMediaReferencesForAsset } from "../../services/mediaReferenceService";

// ==========================================
// DIALOG STATE
// ==========================================

type DialogState =
  | { type: "closed" }
  | { type: "upload" }
  | { type: "url" }
  | { type: "preview"; mediaId: string }
  | { type: "rename"; mediaId: string }
  | { type: "delete"; mediaId: string };

// ==========================================
// MEDIA LIBRARY
// ==========================================

export default function MediaLibrary() {
  // ZUSTAND STATE

  const assets = useMediaStore((state) => state.assets);

  const addLocalMedia = useMediaStore((state) => state.addLocalMedia);

  const addUrlMedia = useMediaStore((state) => state.addUrlMedia);

  const renameMedia = useMediaStore((state) => state.renameMedia);

  const deleteMedia = useMediaStore((state) => state.deleteMedia);

  const games = useGameStore((state) => state.games);

  // LOCAL UI STATE

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<MediaFilter>("all");

  const [dialog, setDialog] = useState<DialogState>({
    type: "closed",
  });

  const [error, setError] = useState("");

  // ======================================
  // DERIVED DATA
  // ======================================

  const totalImages = assets.filter((asset) => asset.type === "image").length;

  const totalVideos = assets.filter((asset) => asset.type === "video").length;

  const normalizedSearch = search.trim().toLowerCase();

  const filteredAssets = assets
    .filter((asset) => {
      const matchesType = filter === "all" || asset.type === filter;

      const matchesSearch = asset.name.toLowerCase().includes(normalizedSearch);

      return matchesType && matchesSearch;
    })
    .slice()
    .reverse();

  const activeAsset =
    "mediaId" in dialog
      ? assets.find((asset) => asset.id === dialog.mediaId)
      : undefined;

  // ======================================
  // USAGE TRACKING
  // ======================================

  function getUsageCount(asset: MediaAsset): number {
    return getMediaReferencesForAsset(games, asset).length;
  }

  // ======================================
  // DIALOG HANDLERS
  // ======================================

  function closeDialog() {
    setDialog({ type: "closed" });
  }

  function openDialog(nextDialog: DialogState) {
    setError("");
    setDialog(nextDialog);
  }

  async function handleDelete() {
    if (dialog.type !== "delete" || !activeAsset) return;

    try {
      await deleteMedia(activeAsset.id);
      setError("");
      closeDialog();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete media.",
      );
    }
  }

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="media-library">
      <div className="media-summary-grid">
        <div className="media-summary-card">
          <FolderOpen size={24} />

          <span>Total Assets</span>

          <strong>{assets.length}</strong>
        </div>

        <div className="media-summary-card">
          <Image size={24} />

          <span>Images</span>

          <strong>{totalImages}</strong>
        </div>

        <div className="media-summary-card">
          <Film size={24} />

          <span>Videos</span>

          <strong>{totalVideos}</strong>
        </div>
      </div>

      <section className="media-upload-panel">
        <UploadCloud size={44} />

        <h2>Add media to your library</h2>

        <p>Upload local files or import media from a URL.</p>

        <div className="media-upload-actions">
          <button
            type="button"
            className="admin-button admin-button-primary"
            onClick={() => openDialog({ type: "upload" })}
          >
            <Upload size={18} />
            Upload Files
          </button>

          <button
            type="button"
            className="admin-button admin-button-secondary"
            onClick={() => openDialog({ type: "url" })}
          >
            <Link size={18} />
            Import URL
          </button>
        </div>

        <small>
          Local files are temporary and will not survive a page reload.
        </small>
      </section>

      {error && (
        <div className="media-error-banner" role="alert">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <MediaToolbar
        search={search}
        filter={filter}
        resultCount={filteredAssets.length}
        onSearchChange={setSearch}
        onFilterChange={setFilter}
      />

      <MediaGrid
        assets={filteredAssets}
        getUsageCount={getUsageCount}
        onPreview={(mediaId) =>
          openDialog({
            type: "preview",
            mediaId,
          })
        }
        onRename={(mediaId) =>
          openDialog({
            type: "rename",
            mediaId,
          })
        }
        onDelete={(mediaId) =>
          openDialog({
            type: "delete",
            mediaId,
          })
        }
      />

      {dialog.type === "upload" && (
        <MediaUploadDialog
          onUpload={(file) => {
            addLocalMedia(file);
          }}
          onClose={closeDialog}
        />
      )}

      {dialog.type === "url" && (
        <MediaUrlDialog
          onSave={(data) => {
            addUrlMedia(data);
          }}
          onClose={closeDialog}
        />
      )}

      {dialog.type === "preview" && activeAsset && (
        <MediaPreviewDialog
          key={activeAsset.id}
          asset={activeAsset}
          onClose={closeDialog}
        />
      )}

      {dialog.type === "rename" && activeAsset && (
        <MediaRenameDialog
          key={activeAsset.id}
          asset={activeAsset}
          onSave={(name) => renameMedia(activeAsset.id, name)}
          onClose={closeDialog}
        />
      )}

      {dialog.type === "delete" && activeAsset && (
        <ConfirmDialog
          title="Delete Media?"
          message={`Delete "${activeAsset.name}" from the media library? This action cannot be undone.`}
          confirmLabel="Delete Media"
          onConfirm={handleDelete}
          onCancel={closeDialog}
        />
      )}
    </div>
  );
}
