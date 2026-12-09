import { useEffect, useId, useRef, useState } from "react";

import { X, Image, Film, Search, CheckCircle, FolderOpen } from "lucide-react";

import type { MediaFilter } from "../../types/media";

import { useMediaStore } from "../../stores/useMediaStore";

import { formatFileSize } from "../../services/mediaService";

interface MediaPickerDialogProps {
  currentUrl?: string;

  onSelect: (mediaId: string) => void;

  onClose: () => void;
}

export default function MediaPickerDialog({
  currentUrl,
  onSelect,
  onClose,
}: MediaPickerDialogProps) {
  const assets = useMediaStore((state) => state.assets);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<MediaFilter>("all");

  const [selectedId, setSelectedId] = useState<string | null>(
    assets.find((asset) => asset.url === currentUrl)?.id ?? null,
  );

  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const filteredAssets = assets.filter((asset) => {
    const matchesType = filter === "all" || asset.type === filter;

    const matchesSearch = asset.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    return matchesType && matchesSearch;
  });

  const selectedAsset = assets.find((asset) => asset.id === selectedId);

  function handleSelect() {
    if (!selectedAsset) {
      setError("Please select a media asset.");
      return;
    }

    try {
      onSelect(selectedAsset.id);
      onClose();
    } catch (selectionError) {
      setError(
        selectionError instanceof Error
          ? selectionError.message
          : "Unable to assign media.",
      );
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog media-picker-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="media-picker-header">
        <div>
          <h2 id={titleId}>Select Media</h2>

          <p>Choose an asset from your library.</p>
        </div>

        <button
          type="button"
          className="admin-icon-button"
          aria-label="Close media picker"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </header>

      <div className="media-picker-body">
        <div className="media-picker-toolbar">
          <div className="media-search">
            <Search size={18} />

            <input
              type="search"
              value={search}
              placeholder="Search media..."
              aria-label="Search media"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="media-picker-filter"
            aria-label="Filter media type"
            value={filter}
            onChange={(event) => setFilter(event.target.value as MediaFilter)}
          >
            <option value="all">All Media</option>

            <option value="image">Images</option>

            <option value="video">Videos</option>
          </select>
        </div>

        {filteredAssets.length === 0 ? (
          <div className="media-empty-state">
            <FolderOpen size={42} />

            <h3>No media found</h3>

            <p>
              {assets.length === 0
                ? "Add assets in the Media Library first."
                : "Try changing your search filters."}
            </p>
          </div>
        ) : (
          <div className="media-picker-grid">
            {filteredAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                aria-pressed={selectedId === asset.id}
                className={
                  selectedId === asset.id
                    ? "media-picker-item is-selected"
                    : "media-picker-item"
                }
                onClick={() => {
                  setSelectedId(asset.id);
                  setError("");
                }}
              >
                <div className="media-picker-thumbnail">
                  {asset.type === "image" ? (
                    <img src={asset.url} alt={asset.name} loading="lazy" />
                  ) : (
                    <div className="media-picker-video-icon">
                      <Film size={36} />
                      <span>Video</span>
                    </div>
                  )}

                  {selectedId === asset.id && (
                    <span className="media-picker-check">
                      <CheckCircle size={22} />
                    </span>
                  )}
                </div>

                <div className="media-picker-item-info">
                  <strong title={asset.name}>{asset.name}</strong>

                  <span>
                    {asset.type === "image" ? (
                      <Image size={14} />
                    ) : (
                      <Film size={14} />
                    )}

                    {formatFileSize(asset.size)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {error && (
          <p className="media-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <footer className="media-picker-footer">
        <div className="media-picker-selection">
          {selectedAsset
            ? `Selected: ${selectedAsset.name}`
            : "No media selected"}
        </div>

        <div className="media-picker-actions">
          <button
            type="button"
            className="admin-button admin-button-secondary"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="button"
            className="admin-button admin-button-primary"
            disabled={!selectedAsset}
            onClick={handleSelect}
          >
            <CheckCircle size={17} />
            Assign Media
          </button>
        </div>
      </footer>
    </dialog>
  );
}
