import {
  AlertCircle,
  AlertTriangle,
  Info,
  ShieldCheck,
  ShieldAlert,
  Clock,
} from "lucide-react";

import type { ValidationEngineResult } from "../../../../validation";

interface ValidationOverviewProps {
  result: ValidationEngineResult;
  isStale: boolean;
  canPublish: boolean;
}

export default function ValidationOverview({
  result,
  isStale,
  canPublish,
}: ValidationOverviewProps) {
  const { report, diagnostics } = result;

  const errors = report.issues.filter(
    (issue) => issue.severity === "error",
  ).length;

  const warnings = report.issues.filter(
    (issue) => issue.severity === "warning",
  ).length;

  const infos = report.issues.filter(
    (issue) => issue.severity === "info",
  ).length;

  return (
    <div className="validation-overview">
      <div className="validation-summary-grid">
        <article className="validation-metric">
          <AlertCircle size={22} className="validation-error" />
          <span>Errors</span>
          <strong className="validation-error">{errors}</strong>
        </article>

        <article className="validation-metric">
          <AlertTriangle size={22} className="validation-warning" />
          <span>Warnings</span>
          <strong className="validation-warning">{warnings}</strong>
        </article>

        <article className="validation-metric">
          <Info size={22} className="validation-info" />
          <span>Information</span>
          <strong className="validation-info">{infos}</strong>
        </article>

        <article className="validation-metric">
          <Clock size={22} />
          <span>Execution Time</span>
          <strong>
            {diagnostics.executionTimeMs.toFixed(2)}
            <small> ms</small>
          </strong>
        </article>
      </div>

      <div className="validation-readiness">
        {canPublish ? (
          <ShieldCheck size={30} className="validation-success" />
        ) : (
          <ShieldAlert size={30} className="validation-warning" />
        )}

        <div>
          <h3>
            {isStale
              ? "Validation result is outdated"
              : canPublish
                ? "Validation passed"
                : "Game is not ready"}
          </h3>

          <p>
            {isStale
              ? "Run validation again to review the current game."
              : canPublish
                ? "No blocking validation errors were found."
                : errors > 0
                  ? "Resolve the reported errors before publishing."
                  : "Complete all required validation checks."}
          </p>
        </div>
      </div>

      <div className="validation-metadata">
        <span>Rules executed: {diagnostics.executedRules}</span>

        <span>Full validation: {result.isComplete ? "Yes" : "No"}</span>

        <span>Checked: {new Date(report.validatedAt).toLocaleString()}</span>
      </div>
    </div>
  );
}
