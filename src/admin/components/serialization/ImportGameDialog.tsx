import { useEffect, useId, useRef, useState } from "react";

import {
  UploadCloud,
  FileJson,
  LoaderCircle,
  AlertTriangle,
  CheckCircle2,
  Upload,
} from "lucide-react";

import { importGameFile, detectImportConflict } from "../../../serialization";

import type {
  ImportMode,
  ImportConflictStrategy,
  GameImportPreview,
  GameImportCommitResult,
  SerializationIssue,
} from "../../../serialization";

import { commitGameImport } from "../../services/gameImportService";

import { useGameStore } from "../../stores/useGameStore";

import SerializationDialog from "./SerializationDialog";

import {
  GameSummary,
  ValidationSummary,
  MediaSummary,
  SerializationErrors,
  SerializationWarnings,
} from "./SerializationFeedback";
import { formatSerializationSize } from "./serializationUtils";

interface ImportGameDialogProps {
  onClose: () => void;

  onImported?: (result: GameImportCommitResult) => void;
}

export default function ImportGameDialog({
  onClose,
  onImported,
}: ImportGameDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const inputId = useId();

  const requestId = useRef(0);

  const games = useGameStore((state) => state.games);

  const [file, setFile] = useState<File | null>(null);

  const [mode, setMode] = useState<ImportMode>("draft");

  const [preview, setPreview] = useState<GameImportPreview | null>(null);

  const [issues, setIssues] = useState<SerializationIssue[]>([]);

  const [reading, setReading] = useState(false);

  const [dragging, setDragging] = useState(false);

  const [strategy, setStrategy] = useState<ImportConflictStrategy>("reject");

  const [confirmedTarget, setConfirmedTarget] = useState<
    (typeof games)[number] | null
  >(null);

  const [completed, setCompleted] = useState<GameImportCommitResult | null>(
    null,
  );

  // Invalidate pending requests on unmount.

  useEffect(() => {
    return () => {
      requestId.current += 1;
    };
  }, []);

  const conflict = preview
    ? detectImportConflict(preview.document.game, games)
    : null;

  const existingTarget = preview
    ? games.find((game) => game.id === preview.document.game.id)
    : undefined;

  const replaceConfirmed =
    existingTarget !== undefined && confirmedTarget === existingTarget;

  const canImport =
    preview !== null &&
    !reading &&
    completed === null &&
    (!conflict?.hasConflict ||
      strategy === "duplicate" ||
      (strategy === "replace" && replaceConfirmed));

  // ========================================
  // PREPARE IMPORT
  // ========================================

  async function prepareFile(selectedFile: File, selectedMode: ImportMode) {
    const currentRequest = ++requestId.current;

    setFile(selectedFile);
    setPreview(null);
    setIssues([]);
    setCompleted(null);
    setStrategy("reject");
    setConfirmedTarget(null);
    setReading(true);

    try {
      const result = await importGameFile(selectedFile, { mode: selectedMode });

      if (currentRequest !== requestId.current) {
        return;
      }

      if (result.success) {
        setPreview(result.data);
      } else {
        setIssues(result.issues);
      }
    } catch (error) {
      if (currentRequest !== requestId.current) {
        return;
      }

      setIssues([
        {
          code: "IMPORT_FAILED",
          message:
            error instanceof Error
              ? error.message
              : "Unable to prepare import.",
        },
      ]);
    } finally {
      if (currentRequest === requestId.current) {
        setReading(false);
      }
    }
  }

  // ========================================
  // MODE CHANGE
  // ========================================

  function handleModeChange(nextMode: ImportMode) {
    setMode(nextMode);

    if (file) {
      void prepareFile(file, nextMode);
    }
  }

  // ========================================
  // COMMIT IMPORT
  // ========================================

  function handleImport() {
    if (!preview || !canImport) return;

    setIssues([]);

    const latestGames = useGameStore.getState().games;

    const latestTarget = latestGames.find(
      (game) => game.id === preview.document.game.id,
    );

    // Prevent replacing a game that changed
    // after the user's confirmation.

    if (strategy === "replace" && latestTarget !== confirmedTarget) {
      setConfirmedTarget(null);

      setIssues([
        {
          code: "GAME_ID_CONFLICT",
          message:
            "The existing game has changed. Review and confirm replacement again.",
        },
      ]);

      return;
    }

    const result = commitGameImport(preview, strategy);

    if (!result.success) {
      setIssues(result.issues);
      return;
    }

    setCompleted(result.data);
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <SerializationDialog
      title="Import Game"
      description="Import an existing ScenarioForge JSON document."
      busy={reading}
      onClose={onClose}
      footer={
        completed ? (
          <>
            <button type="button" className="sf-button" onClick={onClose}>
              Close
            </button>

            {onImported && (
              <button
                type="button"
                className="sf-button sf-button-primary"
                onClick={() => onImported(completed)}
              >
                Open Editor
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className="sf-button"
              disabled={reading}
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="button"
              className="sf-button sf-button-primary"
              disabled={!canImport}
              onClick={handleImport}
            >
              <Upload size={17} />
              Confirm Import
            </button>
          </>
        )
      }
    >
      {completed ? (
        <section className="sf-import-success" role="status">
          <CheckCircle2 size={52} />

          <h3>Game imported successfully</h3>

          <strong>{completed.gameTitle}</strong>

          <p>Action: {completed.action}</p>

          <small>{completed.gameId}</small>
        </section>
      ) : (
        <>
          {/* FILE INPUT */}

          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept=".json,application/json"
            hidden
            disabled={reading}
            onChange={(event) => {
              const selectedFile = event.target.files?.[0];

              event.target.value = "";

              if (selectedFile) {
                void prepareFile(selectedFile, mode);
              }
            }}
          />

          {/* DROP ZONE */}

          <button
            type="button"
            className={`sf-drop-zone ${dragging ? "sf-drop-zone-active" : ""}`}
            disabled={reading}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();

              if (!reading) {
                setDragging(true);
              }
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);

              if (reading) return;

              const files = event.dataTransfer.files;

              if (files.length !== 1) {
                setPreview(null);
                setFile(null);

                setIssues([
                  {
                    code: "IMPORT_FAILED",
                    message: "Select exactly one JSON file.",
                  },
                ]);

                return;
              }

              void prepareFile(files[0], mode);
            }}
          >
            <UploadCloud size={38} />

            <strong>Drag & drop JSON file</strong>

            <span>or click to browse files</span>

            <small>Maximum file size: 10 MiB</small>
          </button>

          {/* SELECTED FILE */}

          {file && (
            <div className="sf-file-info">
              <FileJson size={28} />

              <div>
                <strong>{file.name}</strong>

                <small>{formatSerializationSize(file.size)}</small>
              </div>
            </div>
          )}

          {/* IMPORT MODE */}

          <fieldset className="sf-fieldset" disabled={reading}>
            <legend>Import Mode</legend>

            <label className="sf-radio-option">
              <input
                type="radio"
                name="import-mode"
                checked={mode === "draft"}
                onChange={() => handleModeChange("draft")}
              />

              <div>
                <strong>Draft Import</strong>
                <small>
                  Allow semantic validation errors for further editing.
                </small>
              </div>
            </label>

            <label className="sf-radio-option">
              <input
                type="radio"
                name="import-mode"
                checked={mode === "validated"}
                onChange={() => handleModeChange("validated")}
              />

              <div>
                <strong>Validated Import</strong>
                <small>Require all blocking checks to pass.</small>
              </div>
            </label>
          </fieldset>

          {/* LOADING STATE */}

          {reading && (
            <div className="sf-loading" role="status">
              <LoaderCircle size={22} className="sf-spinner" />
              Reading and validating game...
            </div>
          )}

          <SerializationErrors issues={issues} />

          {/* IMPORT PREVIEW */}

          {preview && (
            <>
              <div className="sf-preview-heading">
                <h3>Import Preview</h3>

                <span>Schema V{preview.document.schemaVersion}</span>
              </div>

              <GameSummary game={preview.document.game} />

              <ValidationSummary report={preview.validationReport} />

              <MediaSummary report={preview.mediaReport} />

              <SerializationWarnings warnings={preview.warnings} />

              {/* CONFLICT RESOLUTION */}

              {conflict?.hasConflict && (
                <section className="sf-conflict-card">
                  <h4>
                    <AlertTriangle size={19} />
                    Game ID Conflict
                  </h4>

                  <p>
                    Existing game: <strong>{conflict.existingGameTitle}</strong>
                  </p>

                  <small>{conflict.incomingGameId}</small>

                  <fieldset className="sf-fieldset">
                    <legend>Conflict Resolution</legend>

                    {(
                      [
                        {
                          value: "reject",
                          label: "Reject import",
                          description: "Keep the existing game unchanged.",
                        },
                        {
                          value: "duplicate",
                          label: "Create a duplicate",
                          description: "Import with a new game ID.",
                        },
                        {
                          value: "replace",
                          label: "Replace existing game",
                          description: "Overwrite the existing game.",
                        },
                      ] as const
                    ).map((option) => (
                      <label key={option.value} className="sf-radio-option">
                        <input
                          type="radio"
                          name="import-conflict"
                          checked={strategy === option.value}
                          onChange={() => {
                            setStrategy(option.value);
                            setConfirmedTarget(null);
                          }}
                        />

                        <div>
                          <strong>{option.label}</strong>

                          <small>{option.description}</small>
                        </div>
                      </label>
                    ))}
                  </fieldset>

                  {strategy === "replace" && (
                    <label className="sf-checkbox sf-replace-confirmation">
                      <input
                        type="checkbox"
                        checked={replaceConfirmed}
                        onChange={(event) =>
                          setConfirmedTarget(
                            event.target.checked
                              ? (existingTarget ?? null)
                              : null,
                          )
                        }
                      />

                      <span>
                        I understand that the existing game will be overwritten
                        and this action cannot be undone.
                      </span>
                    </label>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </SerializationDialog>
  );
}
