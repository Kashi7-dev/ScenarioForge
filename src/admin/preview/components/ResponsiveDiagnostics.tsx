import {
  CheckCircle2,
  AlertTriangle,
  Monitor,
  ArrowLeftRight,
  ArrowUpDown,
} from "lucide-react";

import "../styles/ResponsiveDiagnostics.css";

export interface ResponsiveDiagnosticResult {
  horizontalOverflow: boolean;
  verticalOverflow: boolean;
  documentWidth: number;
  documentHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}

interface ResponsiveDiagnosticsProps {
  result: ResponsiveDiagnosticResult | null;
}

export default function ResponsiveDiagnostics({
  result,
}: ResponsiveDiagnosticsProps) {
  if (!result) {
    return (
      <div className="sf-responsive-diagnostics">
        <span className="sf-diagnostics-loading">
          Waiting for viewport diagnostics...
        </span>
      </div>
    );
  }

  const issues = [result.horizontalOverflow, result.verticalOverflow].filter(
    Boolean,
  ).length;

  return (
    <div className="sf-responsive-diagnostics">
      <div className="sf-diagnostics-heading">
        <div>
          <Monitor size={17} />

          <strong>Responsive Diagnostics</strong>
        </div>

        <span
          className={
            issues > 0
              ? "sf-diagnostics-status warning"
              : "sf-diagnostics-status success"
          }
        >
          {issues > 0 ? (
            <>
              <AlertTriangle size={14} />
              {issues} Issues
            </>
          ) : (
            <>
              <CheckCircle2 size={14} />
              No Overflow
            </>
          )}
        </span>
      </div>

      <div className="sf-diagnostics-grid">
        <div className="sf-diagnostics-item">
          <ArrowLeftRight size={16} />

          <div>
            <span>Horizontal Overflow</span>

            <strong
              className={
                result.horizontalOverflow
                  ? "diagnostic-error"
                  : "diagnostic-success"
              }
            >
              {result.horizontalOverflow ? "Detected" : "None"}
            </strong>
          </div>
        </div>

        <div className="sf-diagnostics-item">
          <ArrowUpDown size={16} />

          <div>
            <span>Vertical Overflow</span>

            <strong
              className={
                result.verticalOverflow
                  ? "diagnostic-error"
                  : "diagnostic-success"
              }
            >
              {result.verticalOverflow ? "Detected" : "None"}
            </strong>
          </div>
        </div>

        <div className="sf-diagnostics-item">
          <div>
            <span>Document Size</span>

            <strong>
              {result.documentWidth} × {result.documentHeight}
            </strong>
          </div>
        </div>

        <div className="sf-diagnostics-item">
          <div>
            <span>Viewport Size</span>

            <strong>
              {result.viewportWidth} × {result.viewportHeight}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
