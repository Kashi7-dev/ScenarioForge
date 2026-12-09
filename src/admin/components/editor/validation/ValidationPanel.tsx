import {
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  AlertCircle,
  ClipboardCheck,
} from "lucide-react";

import type { Game } from "../../../../types/game";

import type { ValidationIssue } from "../../../../validation";

import type useGameValidation from "../../../hooks/useGameValidation";

import ValidationOverview from "./ValidationOverview";

import GraphDiagnostics from "./GraphDiagnostics";

import ValidationIssueList from "./ValidationIssueList";

import "../../../styles/ValidationPanel.css";

interface ValidationPanelProps {
  game: Game;

  validation: ReturnType<typeof useGameValidation>;

  onNavigate: (issue: ValidationIssue) => void;
}

export default function ValidationPanel({
  game,
  validation,
  onNavigate,
}: ValidationPanelProps) {
  const { result, error, isStale, canPublish, runValidation, resetValidation } =
    validation;

  return (
    <section className="validation-panel">
      <header className="validation-panel-header">
        <div>
          <div className="validation-section-heading">
            <ShieldCheck size={26} />
            <h2>Game Validation</h2>
          </div>

          <p>
            Check structural integrity, game flow, media and interaction
            settings.
          </p>
        </div>

        <div className="validation-actions">
          {(result || error) && (
            <button
              type="button"
              className="admin-button admin-button-secondary"
              onClick={resetValidation}
            >
              Clear Report
            </button>
          )}

          <button
            type="button"
            className="admin-button admin-button-primary"
            onClick={runValidation}
          >
            <RefreshCw size={18} />

            {result ? "Run Again" : "Validate Game"}
          </button>
        </div>
      </header>

      {error && (
        <div className="validation-notice validation-notice-error" role="alert">
          <AlertCircle size={22} />

          <div>
            <strong>Validation failed</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {isStale && (
        <div className="validation-notice" role="status">
          <AlertTriangle size={22} />

          <div>
            <strong>Game content has changed</strong>

            <p>
              This report belongs to an older version of the game. Run
              validation again.
            </p>
          </div>
        </div>
      )}

      {!result && !error && (
        <div className="validation-empty validation-initial">
          <ClipboardCheck size={56} />

          <h3>Ready to validate</h3>

          <p>
            Run validation to discover structural errors, unreachable scenes,
            trapped cycles and media configuration issues.
          </p>

          <button
            type="button"
            className="admin-button admin-button-primary"
            onClick={runValidation}
          >
            <ShieldCheck size={18} />
            Validate Game
          </button>
        </div>
      )}

      {result && (
        <>
          <ValidationOverview
            result={result}
            isStale={isStale}
            canPublish={canPublish}
          />

          <GraphDiagnostics diagnostics={result.diagnostics} />

          <ValidationIssueList
            game={game}
            issues={result.report.issues}
            onNavigate={onNavigate}
          />

          <section className="validation-card">
            <div className="validation-section-heading">
              <ClipboardCheck size={22} />
              <h3>Rule Execution Details</h3>
            </div>

            <div className="validation-table-wrapper">
              <table className="validation-table">
                <thead>
                  <tr>
                    <th>Rule</th>
                    <th>Phase</th>
                    <th>Issues</th>
                    <th>Time</th>
                  </tr>
                </thead>

                <tbody>
                  {result.ruleResults.map((rule) => (
                    <tr key={rule.ruleId}>
                      <td>{rule.ruleName}</td>
                      <td>{rule.phase}</td>
                      <td>{rule.issueCount}</td>
                      <td>
                        {rule.executionTimeMs.toFixed(2)}
                        {" ms"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
