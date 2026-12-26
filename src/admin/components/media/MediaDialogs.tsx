import { useEffect, useId, useRef, useState } from "react";

import type { FormEvent, ReactNode } from "react";

import { X, Upload, Link, Save, FileVideo, FileImage } from "lucide-react";

import type {
  MediaAsset,
  MediaType,
  MediaUrlFormData,
} from "../../types/media";

import { MEDIA_ACCEPT, MEDIA_CONFIG } from "../../constants/mediaConfig";

import { validateMediaFile } from "../../utils/mediaValidation";

import { formatFileSize } from "../../services/mediaService";

// ==========================================
// 1. COMMON MEDIA DIALOG
// ==========================================

interface MediaDialogProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}

function MediaDialog({
  title,
  children,
  onClose,
  wide = false,
}: MediaDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();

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

  return (
    <dialog
      ref={dialogRef}
      className={
        wide
          ? "admin-dialog media-dialog media-dialog-wide"
          : "admin-dialog media-dialog"
      }
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="media-dialog-header">
        <h2 id={titleId}>{title}</h2>

        <button
          type="button"
          className="admin-icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>

      {children}
    </dialog>
  );
}

// ==========================================
// 2. MEDIA UPLOAD DIALOG
// ==========================================

interface MediaUploadDialogProps {
  onUpload: (file: File) => Promise<unknown> | void;
  onClose: () => void;
}

export function MediaUploadDialog({
  onUpload,
  onClose,
}: MediaUploadDialogProps) {
  const [files, setFiles] = useState<File[]>([]);

  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  function selectFiles(selected: File[]) {
    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of selected) {
      const result = validateMediaFile(file);

      if (result.valid) {
        validFiles.push(file);
      } else {
        errors.push(`${file.name}: ${result.error ?? "Invalid file."}`);
      }
    }

    setFiles(validFiles);
    setError(errors.join("\n"));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    if (files.length === 0) {
      setError("Please select a valid file.");
      return;
    }

    setSubmitting(true);
    setError("");

    const failedFiles: File[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        await onUpload(file);
      } catch (uploadError) {
        failedFiles.push(file);

        errors.push(
          `${file.name}: ${
            uploadError instanceof Error
              ? uploadError.message
              : "Unable to add file."
          }`,
        );
      }
    }

    setSubmitting(false);

    if (failedFiles.length > 0) {
      setFiles(failedFiles);
      setError(errors.join("\n"));
      return;
    }

    onClose();
  }

  return (
    <MediaDialog title="Upload Media" onClose={onClose}>
      <form className="media-dialog-body" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="file"
          accept={MEDIA_ACCEPT}
          multiple
          hidden
          onChange={(event) => {
            selectFiles(Array.from(event.target.files ?? []));

            event.target.value = "";
          }}
        />

        <button
          type="button"
          className="media-file-picker"
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={36} />

          <strong>Choose files</strong>

          <span>JPEG, PNG, WebP, GIF, MP4, WebM</span>

          <span>Images: 10 MiB · Videos: 100 MiB</span>
        </button>

        {files.length > 0 && (
          <div className="media-selected-files">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="media-selected-file"
              >
                {file.type.startsWith("video/") ? (
                  <FileVideo size={22} />
                ) : (
                  <FileImage size={22} />
                )}

                <div className="media-file-info">
                  <strong>{file.name}</strong>

                  <span>{formatFileSize(file.size)}</span>
                </div>

                <button
                  type="button"
                  className="admin-icon-button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() =>
                    setFiles((current) => current.filter((_, i) => i !== index))
                  }
                >
                  <X size={17} />
                </button>
              </div>
            ))}
          </div>
        )}

        {error && (
          <p className="media-error" role="alert">
            {error}
          </p>
        )}

        <div className="media-dialog-actions">
          <button
            type="button"
            className="admin-button admin-button-secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="admin-button admin-button-primary"
            disabled={submitting || files.length === 0}
          >
            <Upload size={17} />
            {submitting ? "Saving..." : `Add ${files.length} File(s)`}
          </button>
        </div>
      </form>
    </MediaDialog>
  );
}

// ==========================================
// 3. MEDIA URL DIALOG
// ==========================================

interface MediaUrlDialogProps {
  onSave: (data: MediaUrlFormData) => Promise<unknown> | void;
  onClose: () => void;
}

export function MediaUrlDialog({ onSave, onClose }: MediaUrlDialogProps) {
  const [name, setName] = useState("");

  const [type, setType] = useState<MediaType>("image");

  const [url, setUrl] = useState("");

  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setError("");

    try {
      await onSave({
        name: name.trim(),
        type,
        url: url.trim(),
      });

      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to import media.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <MediaDialog title="Import Media URL" onClose={onClose}>
      <form className="media-dialog-body" onSubmit={handleSubmit}>
        <div className="admin-form-field">
          <label htmlFor="media-url-name">Media Name</label>

          <input
            id="media-url-name"
            value={name}
            required
            autoFocus
            maxLength={MEDIA_CONFIG.MAX_NAME_LENGTH}
            placeholder="Office introduction"
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="admin-form-field">
          <label htmlFor="media-url-type">Media Type</label>

          <select
            id="media-url-type"
            value={type}
            onChange={(event) => setType(event.target.value as MediaType)}
          >
            <option value="image">Image</option>

            <option value="video">Video</option>
          </select>
        </div>

        <div className="admin-form-field">
          <label htmlFor="media-url">Media URL</label>

          <input
            id="media-url"
            type="text"
            value={url}
            required
            maxLength={MEDIA_CONFIG.MAX_URL_LENGTH}
            placeholder="https://example.com/video.mp4"
            onChange={(event) => setUrl(event.target.value)}
          />

          <small>
            Use a direct media URL or a public asset path such as
            /images/SC_01.jpg.
          </small>
        </div>

        {error && (
          <p className="media-error" role="alert">
            {error}
          </p>
        )}

        <div className="media-dialog-actions">
          <button
            type="button"
            className="admin-button admin-button-secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="admin-button admin-button-primary"
            disabled={submitting || !name.trim() || !url.trim()}
          >
            <Link size={17} />
            {submitting ? "Importing..." : "Import Media"}
          </button>
        </div>
      </form>
    </MediaDialog>
  );
}

// ==========================================
// 4. MEDIA RENAME DIALOG
// ==========================================

interface MediaRenameDialogProps {
  asset: MediaAsset;
  onSave: (name: string) => Promise<unknown> | void;
  onClose: () => void;
}

export function MediaRenameDialog({
  asset,
  onSave,
  onClose,
}: MediaRenameDialogProps) {
  const [name, setName] = useState(asset.name);

  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setError("");

    try {
      await onSave(name.trim());
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to rename media.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <MediaDialog title="Rename Media" onClose={onClose}>
      <form className="media-dialog-body" onSubmit={handleSubmit}>
        <div className="admin-form-field">
          <label htmlFor="media-rename">Media Name</label>

          <input
            id="media-rename"
            value={name}
            autoFocus
            required
            maxLength={MEDIA_CONFIG.MAX_NAME_LENGTH}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        {error && (
          <p className="media-error" role="alert">
            {error}
          </p>
        )}

        <div className="media-dialog-actions">
          <button
            type="button"
            className="admin-button admin-button-secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="admin-button admin-button-primary"
            disabled={submitting || !name.trim() || name.trim() === asset.name}
          >
            <Save size={17} />
            {submitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </MediaDialog>
  );
}

// ==========================================
// 5. MEDIA PREVIEW DIALOG
// ==========================================

interface MediaPreviewDialogProps {
  asset: MediaAsset;
  onClose: () => void;
}

export function MediaPreviewDialog({
  asset,
  onClose,
}: MediaPreviewDialogProps) {
  const [error, setError] = useState(false);

  return (
    <MediaDialog title={asset.name} onClose={onClose} wide>
      <div className="media-dialog-body">
        <div className="media-preview-container">
          {error ? (
            <div className="media-empty-state">
              <h3>Unable to load media</h3>

              <p>Check the URL or file format.</p>
            </div>
          ) : asset.type === "image" ? (
            <img
              src={asset.url}
              alt={asset.name}
              onError={() => setError(true)}
            />
          ) : (
            <video
              src={asset.url}
              controls
              playsInline
              preload="metadata"
              onError={() => setError(true)}
            />
          )}
        </div>

        <div className="media-preview-details">
          <div>
            <span>Type</span>

            <strong>{asset.type}</strong>
          </div>

          <div>
            <span>Source</span>

            <strong>{asset.source}</strong>
          </div>

          <div>
            <span>Size</span>

            <strong>{formatFileSize(asset.size)}</strong>
          </div>

          <div>
            <span>Created</span>

            <strong>{new Date(asset.createdAt).toLocaleString()}</strong>
          </div>
        </div>

        <div className="admin-form-field">
          <label htmlFor="media-preview-url">Media URL</label>

          <input id="media-preview-url" value={asset.url} readOnly />
        </div>

        <div className="media-dialog-actions">
          <button
            type="button"
            className="admin-button admin-button-secondary"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </MediaDialog>
  );
}
