import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { Play, PlayCircle } from "lucide-react";

import ConfirmDialog from "../../components/ConfirmDialog";

import { buildPreviewUrl } from "../previewNavigation";

import type { PreviewMode } from "../types";

import "../../styles/PreviewIntegration.css";

interface PreviewLaunchButtonProps {
  gameId: string;

  startSceneId?: string;

  mode?: PreviewMode;

  autoStart?: boolean;

  compact?: boolean;

  hasUnsavedChanges?: boolean;

  returnTo?: "editor" | "games";

  disabled?: boolean;
}

export default function PreviewLaunchButton({
  gameId,

  startSceneId,

  mode = "draft",

  autoStart = true,

  compact = false,

  hasUnsavedChanges = false,

  returnTo = "editor",

  disabled = false,
}: PreviewLaunchButtonProps) {
  const navigate = useNavigate();

  const [showConfirmation, setShowConfirmation] = useState(false);

  const label = startSceneId ? "Preview from this Scene" : "Preview Game";

  function launchPreview() {
    setShowConfirmation(false);

    navigate(
      buildPreviewUrl(gameId, {
        mode,

        startSceneId,

        autoStart,

        returnTo,
      }),
    );
  }

  function handleClick() {
    if (disabled) {
      return;
    }

    if (hasUnsavedChanges) {
      setShowConfirmation(true);

      return;
    }

    launchPreview();
  }

  return (
    <>
      <button
        type="button"
        className={
          `sf-launch-preview ` + `${compact ? "sf-launch-compact" : ""}`
        }
        title={label}
        aria-label={label}
        disabled={disabled}
        onClick={(event) => {
          event.stopPropagation();

          handleClick();
        }}
      >
        {startSceneId ? <PlayCircle size={18} /> : <Play size={18} />}

        {!compact && <span>{label}</span>}
      </button>

      {showConfirmation && (
        <ConfirmDialog
          title="Unsaved Changes"
          message={
            "Preview uses the last saved game data. " +
            "Your unsaved changes may be lost " +
            "when leaving the editor. " +
            "Continue to Preview?"
          }
          confirmLabel="Continue to Preview"
          onConfirm={launchPreview}
          onCancel={() => setShowConfirmation(false)}
        />
      )}
    </>
  );
}
