import { useState } from "react";

import {
  Image,
  Film,
  ImageOff,
  RefreshCw,
  Trash2,
  Link2,
  AlertCircle,
} from "lucide-react";

import type { GameMedia } from "../../../types/game";

import { useMediaStore } from "../../stores/useMediaStore";

import { formatFileSize } from "../../services/mediaService";

import {
  assignSceneMedia,
  removeSceneMedia,
  assignEndingMedia,
  removeEndingMedia,
} from "../../services/mediaAssignmentService";

import MediaPickerDialog from "./MediaPickerDialog";

import ConfirmDialog from "../ConfirmDialog";

import "../../styles/GameManagement.css";
import "../../styles/MediaLibrary.css";
import "../../styles/MediaAssignment.css";

// ==========================================
// TYPES
// ==========================================

interface MediaAssignmentProps {
  gameId: string;

  nodeId: string;

  nodeType: "scene" | "ending";

  media?: GameMedia;
}

// ==========================================
// MEDIA PREVIEW
// ==========================================

function AssignedMediaPreview({ media }: { media: GameMedia }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="assignment-preview-error">
        <AlertCircle size={36} />

        <strong>Media unavailable</strong>

        <span>Check the media URL or file format.</span>
      </div>
    );
  }

  if (media.type === "image") {
    return (
      <img
        src={media.url}
        alt="Assigned media"
        loading="lazy"
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <video
      src={media.url}
      controls
      preload="metadata"
      playsInline
      onError={() => setHasError(true)}
    />
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function MediaAssignment({
  gameId,
  nodeId,
  nodeType,
  media,
}: MediaAssignmentProps) {
  const assets = useMediaStore((state) => state.assets);

  const [showPicker, setShowPicker] = useState(false);

  const [showRemoveDialog, setShowRemoveDialog] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const assignedAsset = assets.find(
    (asset) => asset.url === media?.url && asset.type === media?.type,
  );

  const title = nodeType === "scene" ? "Scene Media" : "Ending Media";

  function handleAssign(mediaId: string) {
    setError("");
    setSuccess("");

    if (nodeType === "scene") {
      assignSceneMedia(gameId, nodeId, mediaId);
    } else {
      assignEndingMedia(gameId, nodeId, mediaId);
    }

    setSuccess("Media assigned successfully.");
  }

  function handleRemove() {
    try {
      if (nodeType === "scene") {
        removeSceneMedia(gameId, nodeId);
      } else {
        removeEndingMedia(gameId, nodeId);
      }

      setError("");

      setSuccess("Media removed from this node.");
    } catch (removeError) {
      setSuccess("");

      setError(
        removeError instanceof Error
          ? removeError.message
          : "Unable to remove media.",
      );
    } finally {
      setShowRemoveDialog(false);
    }
  }

  return (
    <section className="media-assignment">
      <header className="assignment-heading">
        <Image size={20} />

        <h3>{title}</h3>
      </header>

      <p className="assignment-description">
        Assign an image or video from your media library.
      </p>

      {media ? (
        <>
          <div className="assignment-preview">
            <AssignedMediaPreview
              key={`${media.type}:${media.url}`}
              media={media}
            />
          </div>

          <div className="assignment-details">
            <div className="assignment-media-icon">
              {media.type === "image" ? (
                <Image size={24} />
              ) : (
                <Film size={24} />
              )}
            </div>

            <div className="assignment-media-info">
              <strong>{assignedAsset?.name ?? "Existing media"}</strong>

              <span>
                {media.type}

                {assignedAsset
                  ? ` · ${assignedAsset.source} · ${formatFileSize(
                      assignedAsset.size,
                    )}`
                  : " · External or public asset"}
              </span>
            </div>
          </div>

          <div className="assignment-url">
            <Link2 size={16} />

            <span>{media.url}</span>
          </div>

          {!assignedAsset && (
            <p className="assignment-hint">
              This media is not registered in the Media Library.
            </p>
          )}
        </>
      ) : (
        <div className="assignment-empty">
          <ImageOff size={42} />

          <strong>No media assigned</strong>

          <span>Select an image or video to enhance this {nodeType}.</span>
        </div>
      )}

      {error && (
        <p className="media-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="assignment-success" role="status">
          {success}
        </p>
      )}

      <div className="assignment-actions">
        <button
          type="button"
          className="admin-button admin-button-primary"
          onClick={() => {
            setError("");
            setSuccess("");
            setShowPicker(true);
          }}
        >
          {media ? <RefreshCw size={17} /> : <Image size={17} />}

          {media ? "Replace Media" : "Select Media"}
        </button>

        {media && (
          <button
            type="button"
            className="admin-button admin-button-secondary assignment-remove-button"
            onClick={() => {
              setSuccess("");
              setError("");
              setShowRemoveDialog(true);
            }}
          >
            <Trash2 size={17} />
            Remove Media
          </button>
        )}
      </div>

      {showPicker && (
        <MediaPickerDialog
          currentUrl={media?.url}
          onSelect={handleAssign}
          onClose={() => setShowPicker(false)}
        />
      )}

      {showRemoveDialog && (
        <ConfirmDialog
          title="Remove Media?"
          message={`Remove media from this ${nodeType}? The original asset will remain in the Media Library.`}
          confirmLabel="Remove Media"
          onConfirm={handleRemove}
          onCancel={() => setShowRemoveDialog(false)}
        />
      )}
    </section>
  );
}
