import { useMemo, useState } from "react";

import { Download, FileJson, CheckCircle2 } from "lucide-react";

import type { Game } from "../../../types/game";

import { exportGame, downloadGameExport } from "../../../serialization";

import type { ExportMode, SerializationIssue } from "../../../serialization";

import SerializationDialog from "./SerializationDialog";

import {
  GameSummary,
  ValidationSummary,
  MediaSummary,
  SerializationErrors,
  SerializationWarnings,
} from "./SerializationFeedback";
import { formatSerializationSize } from "./serializationUtils";

interface ExportGameDialogProps {
  game: Game;
  onClose: () => void;
}

export default function ExportGameDialog({
  game,
  onClose,
}: ExportGameDialogProps) {
  const [mode, setMode] = useState<ExportMode>("draft");

  const [prettyPrint, setPrettyPrint] = useState(true);

  const [downloadIssues, setDownloadIssues] = useState<SerializationIssue[]>(
    [],
  );

  const [downloadedJson, setDownloadedJson] = useState<string | null>(null);

  // Regenerate export whenever options
  // or the game data change.

  const result = useMemo(
    () =>
      exportGame(game, {
        mode,
        prettyPrint,
      }),
    [game, mode, prettyPrint],
  );

  const artifact = result.success ? result.data : null;

  const downloadInitiated =
    artifact !== null && downloadedJson === artifact.json;

  function handleModeChange(nextMode: ExportMode) {
    setMode(nextMode);
    setDownloadIssues([]);
    setDownloadedJson(null);
  }

  function handleDownload() {
    if (!artifact) return;

    setDownloadIssues([]);
    setDownloadedJson(null);

    const downloadResult = downloadGameExport(artifact);

    if (!downloadResult.success) {
      setDownloadIssues(downloadResult.issues);
      return;
    }

    setDownloadedJson(artifact.json);
  }

  return (
    <SerializationDialog
      title="Export Game"
      description="Save your game as a ScenarioForge JSON document."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="sf-button" onClick={onClose}>
            Close
          </button>

          <button
            type="button"
            className="sf-button sf-button-primary"
            disabled={!artifact}
            onClick={handleDownload}
          >
            <Download size={17} />
            Download JSON
          </button>
        </>
      }
    >
      <GameSummary game={game} />

      <fieldset className="sf-fieldset">
        <legend>Export Mode</legend>

        <label className="sf-radio-option">
          <input
            type="radio"
            name="export-mode"
            checked={mode === "draft"}
            onChange={() => handleModeChange("draft")}
          />

          <div>
            <strong>Draft Export</strong>
            <small>
              Export a game that may contain semantic validation errors.
            </small>
          </div>
        </label>

        <label className="sf-radio-option">
          <input
            type="radio"
            name="export-mode"
            checked={mode === "validated"}
            onChange={() => handleModeChange("validated")}
          />

          <div>
            <strong>Validated Export</strong>
            <small>Require all blocking validation checks to pass.</small>
          </div>
        </label>
      </fieldset>

      <label className="sf-checkbox">
        <input
          type="checkbox"
          checked={prettyPrint}
          onChange={(event) => {
            setPrettyPrint(event.target.checked);
            setDownloadIssues([]);
            setDownloadedJson(null);
          }}
        />
        Pretty print JSON
      </label>

      {!result.success && <SerializationErrors issues={result.issues} />}

      {artifact && (
        <>
          <div className="sf-file-info">
            <FileJson size={28} />

            <div>
              <strong>{artifact.filename}</strong>

              <small>
                {formatSerializationSize(artifact.sizeBytes)}
                {" · Schema Version "}
                {artifact.document.schemaVersion}
              </small>
            </div>
          </div>

          <ValidationSummary report={artifact.validationReport} />

          <MediaSummary report={artifact.mediaReport} />

          <SerializationWarnings warnings={artifact.warnings} />

          <details className="sf-summary-card">
            <summary>Preview JSON</summary>

            <pre className="sf-json-preview">
              {artifact.json.slice(0, 12000)}
              {artifact.json.length > 12000
                ? "\n... Preview truncated ..."
                : ""}
            </pre>
          </details>
        </>
      )}

      <SerializationErrors issues={downloadIssues} />

      {downloadInitiated && (
        <div className="sf-feedback sf-feedback-success" role="status">
          <CheckCircle2 size={18} />
          Download initiated. Check your browser downloads.
        </div>
      )}
    </SerializationDialog>
  );
}
