import { useState } from "react";

import {
  Bug,
  Activity,
  Copy,
  Trash2,
  GitBranch,
  Database,
  Terminal,
  Flag,
} from "lucide-react";

import type { PreviewSession } from "../types";

import { useRuntimeDebugStore } from "./useRuntimeDebugStore";

import type { DebugEventType } from "./types";

import "../../styles/RuntimeDebugPanel.css";

interface RuntimeDebugPanelProps {
  session: PreviewSession;
}

type EventFilter = "all" | DebugEventType;

export default function RuntimeDebugPanel({ session }: RuntimeDebugPanelProps) {
  const data = useRuntimeDebugStore((state) => state.data);

  const clearEvents = useRuntimeDebugStore((state) => state.clearEvents);

  const [eventFilter, setEventFilter] = useState<EventFilter>("all");

  const [copyMessage, setCopyMessage] = useState("");

  const attemptKey = `${session.id}:${session.restartCount}`;

  const currentData = data?.attemptKey === attemptKey ? data : null;

  const snapshot = currentData?.snapshot;

  const game = session.snapshot.game;

  const currentScene = game.scenes.find(
    (scene) => scene.id === snapshot?.currentNodeId,
  );

  const currentEnding = game.endings.find(
    (ending) => ending.id === snapshot?.currentNodeId,
  );

  const currentNode = currentScene ?? currentEnding;

  const nodeType = currentScene
    ? "Scene"
    : currentEnding
      ? "Ending"
      : "Unknown";

  const events = currentData?.events ?? [];

  const filteredEvents = events.filter(
    (event) => eventFilter === "all" || event.type === eventFilter,
  );

  async function handleCopy() {
    if (!currentData) {
      return;
    }

    try {
      const json = JSON.stringify(
        {
          sessionId: session.id,

          snapshotId: session.snapshot.snapshotId,

          restartCount: session.restartCount,

          status: session.status,

          runtime: currentData.snapshot,

          events: currentData.events,
        },
        null,
        2,
      );

      await navigator.clipboard.writeText(json);

      setCopyMessage("Runtime JSON copied.");
    } catch {
      setCopyMessage("Unable to copy runtime JSON.");
    }
  }

  return (
    <aside className="sf-debug-panel">
      {/* HEADER */}

      <header className="sf-debug-header">
        <div className="sf-debug-heading">
          <Bug size={20} />

          <div>
            <h2>Runtime Debugger</h2>
            <p>Inspect game execution</p>
          </div>
        </div>

        <span className="sf-debug-live">{session.status}</span>
      </header>

      {/* SESSION INFORMATION */}

      <section className="sf-debug-section">
        <h3>
          <Database size={16} />
          Session
        </h3>

        <dl className="sf-debug-details">
          <dt>Session ID</dt>
          <dd>{session.id}</dd>

          <dt>Snapshot ID</dt>
          <dd>{session.snapshot.snapshotId}</dd>

          <dt>Mode</dt>
          <dd>{session.mode}</dd>

          <dt>Restarts</dt>
          <dd>{session.restartCount}</dd>

          <dt>Start scene</dt>
          <dd>{session.startSceneId}</dd>
        </dl>
      </section>

      {/* SESSION ERROR */}

      {session.error && (
        <section className="sf-debug-error" role="alert">
          {session.error}
        </section>
      )}

      {!snapshot ? (
        <div className="sf-debug-empty">
          <Activity size={28} />

          <p>Waiting for runtime data...</p>
        </div>
      ) : (
        <>
          {/* CURRENT NODE */}

          <section className="sf-debug-section">
            <h3>
              <GitBranch size={16} />
              Current Node
            </h3>

            <div className="sf-debug-node">
              <strong>{snapshot.currentNodeId}</strong>

              <span>{currentNode?.title ?? "Unknown node"}</span>

              <span className="sf-debug-tag">{nodeType}</span>
            </div>

            {currentEnding && (
              <div className="sf-debug-ending">
                <Flag size={17} />
                Rank: {currentEnding.rank}
              </div>
            )}
          </section>

          {/* RUNTIME STATS */}

          <section className="sf-debug-section">
            <h3>
              <Activity size={16} />
              Runtime Stats
            </h3>

            {game.stats.length === 0 && (
              <p className="sf-debug-muted">No stats defined.</p>
            )}

            {game.stats.map((definition) => {
              const value = snapshot.stats[definition.id];

              const difference =
                typeof value === "number"
                  ? value - definition.initialValue
                  : null;

              const range = definition.max - definition.min;

              const percentage =
                typeof value === "number" &&
                Number.isFinite(value) &&
                Number.isFinite(range) &&
                range > 0
                  ? Math.min(
                      100,
                      Math.max(0, ((value - definition.min) / range) * 100),
                    )
                  : 0;

              return (
                <div className="sf-debug-stat" key={definition.id}>
                  <div className="sf-debug-stat-row">
                    <div>
                      <strong>{definition.name}</strong>

                      <small>{definition.id}</small>
                    </div>

                    <div className="sf-debug-stat-value">
                      <strong>{value ?? "N/A"}</strong>

                      {difference !== null && difference !== 0 && (
                        <span
                          className={
                            difference > 0
                              ? "sf-debug-positive"
                              : "sf-debug-negative"
                          }
                        >
                          {difference > 0 ? "+" : ""}
                          {difference}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sf-debug-progress" aria-hidden="true">
                    <div
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>

                  <div className="sf-debug-stat-range">
                    <span>Min: {definition.min}</span>

                    <span>Initial: {definition.initialValue}</span>

                    <span>Max: {definition.max}</span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* CHOICE HISTORY */}

          <section className="sf-debug-section">
            <h3>
              <GitBranch size={16} />
              Choice History
              <span className="sf-debug-count">{snapshot.history.length}</span>
            </h3>

            {snapshot.history.length === 0 ? (
              <p className="sf-debug-muted">No choices made.</p>
            ) : (
              <div className="sf-debug-history">
                {snapshot.history.map((entry, index) => (
                  <details key={index} className="sf-debug-history-item">
                    <summary>Choice #{index + 1}</summary>

                    <pre>{JSON.stringify(entry, null, 2)}</pre>
                  </details>
                ))}
              </div>
            )}
          </section>

          {/* EVENT LOG */}

          <section className="sf-debug-section">
            <h3>
              <Terminal size={16} />
              Event Log
              <span className="sf-debug-count">{events.length}</span>
            </h3>

            <div className="sf-debug-log-toolbar">
              <select
                aria-label="Filter runtime events"
                value={eventFilter}
                onChange={(event) =>
                  setEventFilter(event.target.value as EventFilter)
                }
              >
                <option value="all">All events</option>

                <option value="init">Initialization</option>

                <option value="node">Node changes</option>

                <option value="choice">Choices</option>

                <option value="stat">Stats</option>

                <option value="finish">Ending</option>

                <option value="state">State</option>
              </select>

              <button
                type="button"
                className="sf-debug-icon-button"
                title="Clear event log"
                aria-label="Clear event log"
                onClick={() => clearEvents(attemptKey)}
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="sf-debug-log">
              {filteredEvents.length === 0 ? (
                <p className="sf-debug-muted">No matching events.</p>
              ) : (
                [...filteredEvents].reverse().map((event) => (
                  <div key={event.id} className="sf-debug-log-entry">
                    <time>
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </time>

                    <span
                      className={
                        `sf-debug-event-type ` + `sf-debug-event-${event.type}`
                      }
                    >
                      [{event.type.toUpperCase()}]
                    </span>

                    <span>{event.message}</span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* RAW STATE */}

          <section className="sf-debug-section">
            <details className="sf-debug-raw">
              <summary>Raw Runtime State</summary>

              <pre>{JSON.stringify(snapshot, null, 2)}</pre>
            </details>

            <button
              type="button"
              className="sf-debug-copy-button"
              onClick={handleCopy}
            >
              <Copy size={16} />
              Copy Runtime JSON
            </button>

            <p className="sf-debug-muted" role="status">
              {copyMessage}
            </p>
          </section>
        </>
      )}
    </aside>
  );
}
