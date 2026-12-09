import { useEffect, useRef, useState } from "react";

import type { FormEvent } from "react";

import { X, Save, Plus } from "lucide-react";

import type { GameFormData, GameFormMode } from "../types/admin";

interface GameFormDialogProps {
  mode: GameFormMode;

  initialData?: GameFormData;

  onClose: () => void;

  onSubmit: (data: GameFormData) => void;
}

export default function GameFormDialog({
  mode,
  initialData,
  onClose,
  onSubmit,
}: GameFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [title, setTitle] = useState(initialData?.title ?? "");

  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );

  const [error, setError] = useState("");

  const isEditing = mode === "edit";

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setError("Game title is required.");
      return;
    }

    if (normalizedTitle.length > 100) {
      setError("Game title must not exceed 100 characters.");
      return;
    }

    if (description.trim().length > 1000) {
      setError("Description must not exceed 1000 characters.");
      return;
    }

    setError("");

    onSubmit({
      title: normalizedTitle,
      description: description.trim(),
    });
  }

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog"
      aria-labelledby="game-form-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        <div className="admin-dialog-header">
          <div>
            <h2 id="game-form-title">
              {isEditing ? "Edit Game" : "Create New Game"}
            </h2>

            <p>
              {isEditing
                ? "Update your game information."
                : "Start building a new interactive experience."}
            </p>
          </div>

          <button
            type="button"
            className="admin-icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={21} />
          </button>
        </div>

        <div className="admin-dialog-body">
          <div className="admin-form-field">
            <label htmlFor="game-title">Game Title *</label>

            <input
              id="game-title"
              type="text"
              value={title}
              maxLength={100}
              required
              autoFocus
              placeholder="Customer Service Simulator"
              onChange={(event) => {
                setTitle(event.target.value);
                setError("");
              }}
            />

            <span className="admin-field-counter">{title.length}/100</span>
          </div>

          <div className="admin-form-field">
            <label htmlFor="game-description">Description</label>

            <textarea
              id="game-description"
              value={description}
              maxLength={1000}
              rows={5}
              placeholder="Describe your interactive game..."
              onChange={(event) => setDescription(event.target.value)}
            />

            <span className="admin-field-counter">
              {description.length}/1000
            </span>
          </div>

          {error && (
            <div className="admin-form-error" role="alert">
              {error}
            </div>
          )}
        </div>

        <div className="admin-dialog-footer">
          <button
            type="button"
            className="admin-button admin-button-secondary"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="admin-button admin-button-primary"
            disabled={!title.trim()}
          >
            {isEditing ? <Save size={17} /> : <Plus size={17} />}

            {isEditing ? "Save Changes" : "Create Game"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
