import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileJson,
} from "lucide-react";

import type { Game } from "../../../types/game";

import type {
  SerializationIssue,
  MediaPortabilityReport,
} from "../../../serialization";

import type { ValidationReport } from "../../../validation";

// ==========================================
// SERIALIZATION ERRORS
// ==========================================

export function SerializationErrors({
  issues,
}: {
  issues: SerializationIssue[];
}) {
  if (issues.length === 0) return null;

  return (
    <section className="sf-feedback sf-feedback-error" role="alert">
      <h4>
        <AlertCircle size={18} />
        Operation failed
      </h4>

      <ul>
        {issues.map((issue, index) => (
          <li key={`${issue.code}-${index}`}>
            <strong>{issue.code}</strong>

            <p>{issue.message}</p>

            {issue.path && <code>{issue.path}</code>}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ==========================================
// WARNING LIST
// ==========================================

export function SerializationWarnings({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;

  return (
    <section className="sf-feedback sf-feedback-warning">
      <h4>
        <AlertTriangle size={18} />
        Warnings
      </h4>

      <ul>
        {warnings.map((warning, index) => (
          <li key={index}>{warning}</li>
        ))}
      </ul>
    </section>
  );
}

// ==========================================
// GAME SUMMARY
// ==========================================

export function GameSummary({ game }: { game: Game }) {
  const totalChoices = game.scenes.reduce(
    (total, scene) => total + scene.choices.length,
    0,
  );

  const metrics = [
    {
      label: "Scenes",
      value: game.scenes.length,
    },
    {
      label: "Choices",
      value: totalChoices,
    },
    {
      label: "Endings",
      value: game.endings.length,
    },
    {
      label: "Stats",
      value: game.stats.length,
    },
  ];

  return (
    <section className="sf-summary-card">
      <div className="sf-game-summary-heading">
        <FileJson size={26} />

        <div>
          <h3>{game.title || "Untitled Game"}</h3>
          <small>{game.id}</small>
        </div>
      </div>

      <p>{game.description || "No description provided."}</p>

      <div className="sf-metrics-grid">
        {metrics.map((metric) => (
          <div className="sf-metric" key={metric.label}>
            <strong>{metric.value}</strong>
            <span>{metric.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// VALIDATION SUMMARY
// ==========================================

export function ValidationSummary({ report }: { report: ValidationReport }) {
  return (
    <section className="sf-summary-card">
      <h4>Validation Summary</h4>

      <div className="sf-validation-status">
        {report.canPublish ? (
          <>
            <CheckCircle2 size={18} className="sf-text-success" />
            <span>Passed current validation checks</span>
          </>
        ) : (
          <>
            <AlertTriangle size={18} className="sf-text-warning" />
            <span>Not ready for publishing</span>
          </>
        )}
      </div>

      <div className="sf-metrics-grid sf-three-columns">
        <div className="sf-metric sf-text-error">
          <strong>{report.summary.errors}</strong>
          <span>Errors</span>
        </div>

        <div className="sf-metric sf-text-warning">
          <strong>{report.summary.warnings}</strong>
          <span>Warnings</span>
        </div>

        <div className="sf-metric">
          <strong>{report.summary.infos}</strong>
          <span>Information</span>
        </div>
      </div>

      {report.issues.length > 0 && (
        <details className="sf-issue-details">
          <summary>View validation issues ({report.issues.length})</summary>

          <ul>
            {report.issues.map((issue, index) => (
              <li key={`${issue.code}-${index}`}>
                <strong>{issue.severity.toUpperCase()}</strong>

                <p>{issue.message}</p>

                {issue.suggestion && <small>{issue.suggestion}</small>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

// ==========================================
// MEDIA PORTABILITY SUMMARY
// ==========================================

export function MediaSummary({ report }: { report: MediaPortabilityReport }) {
  return (
    <section className="sf-summary-card">
      <h4>Media Portability</h4>

      <div className="sf-metrics-grid sf-three-columns">
        <div className="sf-metric sf-text-success">
          <strong>{report.portableCount}</strong>
          <span>Remote</span>
        </div>

        <div className="sf-metric sf-text-warning">
          <strong>{report.environmentDependentCount}</strong>
          <span>Public</span>
        </div>

        <div className="sf-metric sf-text-error">
          <strong>{report.nonPortableCount}</strong>
          <span>Blocked</span>
        </div>
      </div>

      <p className="sf-muted">
        Media files are not embedded in the exported JSON. Remote availability
        is not verified.
      </p>

      {report.items.length > 0 && (
        <details className="sf-issue-details">
          <summary>View media references</summary>

          <ul>
            {report.items.map((item, index) => (
              <li key={`${item.nodeId}-${index}`}>
                <strong>{item.nodeTitle}</strong>
                <p>{item.message}</p>
                <small>{item.url}</small>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

// ==========================================
// FILE SIZE FORMATTER
// ==========================================

export function formatSerializationSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KiB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}
