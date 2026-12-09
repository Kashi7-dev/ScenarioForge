import { useState } from "react";

import {
  Image,
  Film,
  Eye,
  Pencil,
  Trash2,
  Link2,
  AlertCircle,
} from "lucide-react";

import type { MediaAsset } from "../../types/media";

import { formatFileSize } from "../../services/mediaService";

interface MediaCardProps {
  asset: MediaAsset;
  usageCount: number;
  onPreview: () => void;
  onRename: () => void;
  onDelete: () => void;
}

export default function MediaCard({
  asset,
  usageCount,
  onPreview,
  onRename,
  onDelete,
}: MediaCardProps) {
  const [hasError, setHasError] = useState(false);

  const MediaIcon = asset.type === "image" ? Image : Film;

  return (
    <article className="media-card">
      <button
        type="button"
        className="media-card-thumbnail"
        onClick={onPreview}
        aria-label={`Preview ${asset.name}`}
      >
        {hasError ? (
          <div className="media-thumbnail-fallback">
            <AlertCircle size={32} />
            <span>Preview unavailable</span>
          </div>
        ) : asset.type === "image" ? (
          <img
            src={asset.url}
            alt={asset.name}
            loading="lazy"
            onError={() => setHasError(true)}
          />
        ) : (
          <video
            src={asset.url}
            preload="metadata"
            muted
            playsInline
            onError={() => setHasError(true)}
          />
        )}

        <span className="media-type-label">
          <MediaIcon size={14} />
          {asset.type}
        </span>
      </button>

      <div className="media-card-content">
        <h3 title={asset.name}>{asset.name}</h3>

        <div className="media-card-metadata">
          <span>{formatFileSize(asset.size)}</span>
          <span>{asset.source}</span>
        </div>

        <div className="media-card-usage">
          <Link2 size={15} />

          <span>Used by {usageCount} node(s)</span>
        </div>

        <div className="media-card-actions">
          <button
            type="button"
            className="admin-icon-button"
            title="Preview"
            aria-label={`Preview ${asset.name}`}
            onClick={onPreview}
          >
            <Eye size={18} />
          </button>

          <button
            type="button"
            className="admin-icon-button"
            title="Rename"
            aria-label={`Rename ${asset.name}`}
            onClick={onRename}
          >
            <Pencil size={18} />
          </button>

          <button
            type="button"
            className="admin-icon-button media-delete-button"
            title={
              usageCount > 0 ? "Media is currently in use" : "Delete media"
            }
            aria-label={`Delete ${asset.name}`}
            disabled={usageCount > 0}
            onClick={onDelete}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
