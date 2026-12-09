import { useEffect, useRef, useId } from "react";

import type { ReactNode } from "react";

import { X } from "lucide-react";

import "../../styles/Serialization.css";

interface SerializationDialogProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  busy?: boolean;
  onClose: () => void;
}

export default function SerializationDialog({
  title,
  description,
  children,
  footer,
  busy = false,
  onClose,
}: SerializationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();
  const descriptionId = useId();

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
      className="sf-serialization-dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onClose();
        }
      }}
    >
      <header className="sf-dialog-header">
        <div>
          <h2 id={titleId}>{title}</h2>

          {description && <p id={descriptionId}>{description}</p>}
        </div>

        <button
          type="button"
          className="sf-icon-button"
          aria-label="Close dialog"
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </header>

      <div className="sf-dialog-body">{children}</div>

      {footer && <footer className="sf-dialog-footer">{footer}</footer>}
    </dialog>
  );
}
