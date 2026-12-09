import { useEffect, useRef } from "react";

import { AlertTriangle, Trash2, X } from "lucide-react";

interface ConfirmDialogProps {
  title: string;

  message: string;

  confirmLabel?: string;

  onConfirm: () => void;

  onCancel: () => void;
}

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Delete Game",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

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

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog admin-confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <div className="admin-dialog-header">
        <div className="admin-confirm-icon">
          <AlertTriangle size={25} />
        </div>

        <button
          type="button"
          className="admin-icon-button"
          aria-label="Close dialog"
          onClick={onCancel}
        >
          <X size={21} />
        </button>
      </div>

      <div className="admin-dialog-body">
        <h2 id="confirm-dialog-title">{title}</h2>

        <p id="confirm-dialog-message">{message}</p>
      </div>

      <div className="admin-dialog-footer">
        <button
          type="button"
          className="admin-button admin-button-secondary"
          autoFocus
          onClick={onCancel}
        >
          Cancel
        </button>

        <button
          type="button"
          className="admin-button admin-button-danger"
          onClick={onConfirm}
        >
          <Trash2 size={17} />

          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
