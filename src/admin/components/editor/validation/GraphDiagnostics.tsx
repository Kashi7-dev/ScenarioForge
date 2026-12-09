import { GitBranch, AlertCircle } from "lucide-react";

import type { ValidationDiagnostics } from "../../../../validation";

interface GraphDiagnosticsProps {
  diagnostics: ValidationDiagnostics;
}

export default function GraphDiagnostics({
  diagnostics,
}: GraphDiagnosticsProps) {
  const coverage = diagnostics.reachabilityCoverage;

  const metrics = [
    {
      label: "Total Nodes",
      value: diagnostics.totalNodes,
    },
    {
      label: "Scenes",
      value: diagnostics.totalScenes,
    },
    {
      label: "Endings",
      value: diagnostics.totalEndings,
    },
    {
      label: "Choices",
      value: diagnostics.totalChoices,
    },
    {
      label: "Reachable Scenes",
      value: diagnostics.reachableScenes,
    },
    {
      label: "Reachable Endings",
      value: diagnostics.reachableEndings,
    },
    {
      label: "Unreachable Scenes",
      value: diagnostics.unreachableScenes,
    },
    {
      label: "Unreachable Endings",
      value: diagnostics.unreachableEndings,
    },
    {
      label: "Cycle Groups",
      value: diagnostics.cycleGroups,
    },
    {
      label: "Trapped Cycles",
      value: diagnostics.trappedCycles,
    },
    {
      label: "Dead-end Scenes",
      value: diagnostics.deadEndScenes,
    },
    {
      label: "Trapped Scenes",
      value: diagnostics.trappedScenes,
    },
  ];

  return (
    <section className="validation-card">
      <div className="validation-section-heading">
        <GitBranch size={22} />
        <h3>Graph Diagnostics</h3>
      </div>

      {!diagnostics.graphAnalyzed ? (
        <div className="validation-notice">
          <AlertCircle size={20} />

          <p>
            Graph analysis is unavailable. Resolve invalid node IDs or start
            scene configuration and run validation again.
          </p>
        </div>
      ) : (
        <>
          <div className="validation-coverage">
            <div className="validation-coverage-heading">
              <span>Reachability Coverage</span>

              <strong>{coverage === null ? "N/A" : `${coverage}%`}</strong>
            </div>

            <progress
              className="validation-progress"
              value={coverage ?? 0}
              max={100}
              aria-label="Reachability coverage"
            />

            <p>
              {diagnostics.reachableScenes + diagnostics.reachableEndings}
              {" / "}
              {diagnostics.totalNodes}
              {" reachable nodes"}
            </p>
          </div>

          <div className="validation-diagnostics-grid">
            {metrics.map((metric) => (
              <div key={metric.label} className="validation-diagnostic">
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </div>
            ))}
          </div>

          <div className="validation-completion">
            <span>Scenes with a path to an ending</span>

            <strong>
              {diagnostics.scenesCanReachEnding}
              {" / "}
              {diagnostics.totalScenes}
            </strong>
          </div>
        </>
      )}
    </section>
  );
}
