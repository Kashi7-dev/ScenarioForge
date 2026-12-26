import { useEffect, useRef, useState } from "react";

import { Link, useParams, useSearchParams } from "react-router-dom";
import type { Game } from "../../types/game";
import {
  ArrowLeft,
  Play,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  Bug,
} from "lucide-react";

import { useGameStore } from "../stores/useGameStore";

import { usePreviewStore } from "../preview/usePreviewStore";

import { isSnapshotStale } from "../preview/snapshotService";

import {
  readPreviewOptions,
  buildPreviewReturnUrl,
} from "../preview/previewNavigation";

import type { PreviewMode } from "../preview/types";

import PreviewPlayer from "../preview/components/PreviewPlayer";

import RuntimeDebugPanel from "../preview/debug/RuntimeDebugPanel";

import "../styles/PreviewPlayer.css";
import "../styles/RuntimeDebugPanel.css";
// ==========================================
// SIMULATOR PREVIEW WORKSPACE
// ==========================================

interface SimulatorPreviewWorkspaceProps {
  gameId: string;
}

function SimulatorPreviewWorkspace({ gameId }: SimulatorPreviewWorkspaceProps) {
  const session = usePreviewStore((state) => state.session);

  const issues = usePreviewStore((state) => state.issues);

  const openPreviewFromGame = usePreviewStore(
    (state) => state.openPreviewFromGame,
  );

  const startPreview = usePreviewStore((state) => state.startPreview);

  const closePreview = usePreviewStore((state) => state.closePreview);

  const clearIssues = usePreviewStore((state) => state.clearIssues);

  const [receivedGame, setReceivedGame] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [ownedSessionId, setOwnedSessionId] = useState<string | null>(null);

  const sessionRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;

    function sendReady() {
      if (!window.parent || window.parent === window) {
        setError("Simulator must run inside an iframe.");
        return;
      }

      window.parent.postMessage(
        {
          type: "SIMULATOR_READY",
          gameId,
        },
        window.location.origin,
      );
    }

    function handleMessage(event: MessageEvent) {
      // Only accept messages from the same-origin parent.
      if (event.source !== window.parent) {
        return;
      }

      if (event.origin !== window.location.origin) {
        return;
      }

      const data = event.data;

      if (!data || typeof data !== "object") {
        return;
      }

      if (data.type !== "SIMULATOR_GAME_UPDATE") {
        return;
      }

      if (data.gameId !== gameId) {
        return;
      }

      const game = data.game as Game;

      if (
        !game ||
        typeof game !== "object" ||
        game.id !== gameId ||
        !Array.isArray(game.scenes) ||
        !Array.isArray(game.endings) ||
        !Array.isArray(game.stats)
      ) {
        setError("Received an invalid Game snapshot.");
        return;
      }

      const result = openPreviewFromGame(game, {
        mode: "draft",
      });

      if (!result.success) {
        setError(result.issues.map((issue) => issue.message).join("; "));

        return;
      }

      if (!mounted) {
        return;
      }

      sessionRef.current = result.data.id;

      setOwnedSessionId(result.data.id);

      setError(null);

      setReceivedGame(true);

      startPreview(result.data.id);

      // Confirm successful reception.
      window.parent.postMessage(
        {
          type: "SIMULATOR_GAME_RECEIVED",
          gameId,
        },
        window.location.origin,
      );
    }

    window.addEventListener("message", handleMessage);

    clearIssues();

    sendReady();

    return () => {
      mounted = false;

      window.removeEventListener("message", handleMessage);

      const current = usePreviewStore.getState().session;

      if (current && current.id === sessionRef.current) {
        closePreview();
      }
    };
  }, [gameId, openPreviewFromGame, startPreview, closePreview, clearIssues]);

  const activeSession =
    session &&
    session.snapshot.sourceGameId === gameId &&
    session.id === ownedSessionId
      ? session
      : null;

  return (
    <div className="sf-simulator-preview">
      {error && (
        <div className="sf-simulator-preview-error" role="alert">
          <AlertTriangle size={20} />

          <span>{error}</span>
        </div>
      )}

      {issues.length > 0 && (
        <div className="sf-simulator-preview-error" role="alert">
          {issues.map((issue, index) => (
            <p key={`${issue.code}-${index}`}>{issue.message}</p>
          ))}
        </div>
      )}

      {!receivedGame && !error && (
        <div className="sf-simulator-preview-loading">
          <RefreshCw size={24} />

          <p>Waiting for Game snapshot...</p>
        </div>
      )}

      {activeSession && (
        <PreviewPlayer key={activeSession.id} session={activeSession} />
      )}
    </div>
  );
}
// ==========================================
// PREVIEW WORKSPACE
// ==========================================

interface PreviewWorkspaceProps {
  gameId: string;
}

function PreviewWorkspace({ gameId }: PreviewWorkspaceProps) {
  const [searchParams] = useSearchParams();

  const [routeOptions] = useState(() => readPreviewOptions(searchParams));

  const game = useGameStore((state) =>
    state.games.find((item) => item.id === gameId),
  );

  const session = usePreviewStore((state) => state.session);

  const issues = usePreviewStore((state) => state.issues);

  const openPreview = usePreviewStore((state) => state.openPreview);

  const startPreview = usePreviewStore((state) => state.startPreview);

  const restartPreview = usePreviewStore((state) => state.restartPreview);

  const refreshPreview = usePreviewStore((state) => state.refreshPreview);

  const closePreview = usePreviewStore((state) => state.closePreview);

  const clearIssues = usePreviewStore((state) => state.clearIssues);

  const [mode, setMode] = useState<PreviewMode>(routeOptions.mode);

  const [selectedStart, setSelectedStart] = useState(routeOptions.startSceneId);

  const [showDebugger, setShowDebugger] = useState(true);

  const [ownedSessionId, setOwnedSessionId] = useState<string | null>(() => {
    if (!routeOptions.autoStart) {
      return null;
    }

    const result = openPreview(gameId, {
      mode: routeOptions.mode,
      startSceneId: routeOptions.startSceneId || undefined,
    });

    if (result.success) {
      startPreview(result.data.id);
      return result.data.id;
    }

    return null;
  });

  const ownedSessionRef = useRef<string | null>(ownedSessionId);

  const activeSession =
    session &&
    session.id === ownedSessionId &&
    session.snapshot.sourceGameId === gameId
      ? session
      : null;

  const isStale = activeSession
    ? isSnapshotStale(activeSession.snapshot, game)
    : false;

  const returnUrl = buildPreviewReturnUrl(gameId, routeOptions.returnTo);

  const selectedSceneMissing =
    selectedStart !== "" &&
    !game?.scenes.some((scene) => scene.id === selectedStart);

  // ========================================
  // INITIALIZATION & CLEANUP
  // ========================================

  useEffect(() => {
    clearIssues();

    return () => {
      const current = usePreviewStore.getState().session;

      if (current && current.id === ownedSessionRef.current) {
        closePreview();
      }

      ownedSessionRef.current = null;
    };
  }, [gameId, closePreview, clearIssues]);

  // ========================================
  // PREVIEW ACTIONS
  // ========================================

  function handleStart() {
    if (!game) {
      return;
    }

    const result = openPreview(game.id, {
      mode,

      startSceneId: selectedStart || game.startSceneId,
    });

    if (!result.success) {
      return;
    }

    ownedSessionRef.current = result.data.id;

    setOwnedSessionId(result.data.id);

    startPreview(result.data.id);
  }

  function handleRestart() {
    if (!activeSession) {
      return;
    }

    restartPreview(activeSession.id);
  }

  function handleRefresh() {
    if (!activeSession) {
      return;
    }

    const result = refreshPreview();

    if (!result.success) {
      return;
    }

    ownedSessionRef.current = result.data.id;

    setOwnedSessionId(result.data.id);

    startPreview(result.data.id);
  }

  function handleStop() {
    if (activeSession) {
      closePreview();
    }

    ownedSessionRef.current = null;

    setOwnedSessionId(null);

    clearIssues();
  }

  // ========================================
  // GAME NOT FOUND
  // ========================================

  if (!game) {
    return (
      <div className="admin-empty-state">
        <AlertTriangle size={42} />

        <h2>Game not found</h2>

        <p>This game does not exist in your current workspace.</p>

        <Link to="/admin/games">Back to Games</Link>
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="admin-page sf-preview-page">
      <header className="sf-preview-header">
        <Link
          to={returnUrl}
          className="admin-icon-button"
          aria-label={
            routeOptions.returnTo === "games"
              ? "Back to Games"
              : "Back to Game Editor"
          }
          title={
            routeOptions.returnTo === "games"
              ? "Back to Games"
              : "Back to Game Editor"
          }
        >
          <ArrowLeft size={20} />
        </Link>

        <div>
          <span className="admin-eyebrow">GAME PREVIEW</span>

          <h1>{game.title}</h1>

          <p>Test your saved game in an isolated runtime environment.</p>
        </div>
      </header>

      {/* PREVIEW CONFIGURATION */}

      <section className="sf-preview-toolbar">
        <label className="sf-preview-field">
          <span>Preview mode</span>

          <select
            value={mode}
            onChange={(event) => setMode(event.target.value as PreviewMode)}
          >
            <option value="draft">Draft Preview</option>

            <option value="validated">Validated Preview</option>
          </select>
        </label>

        <label className="sf-preview-field">
          <span>Start scene</span>

          <select
            value={selectedStart}
            onChange={(event) => setSelectedStart(event.target.value)}
          >
            <option value="">Default Start Scene</option>

            {selectedSceneMissing && (
              <option value={selectedStart}>
                Missing Scene ({selectedStart})
              </option>
            )}

            {game.scenes.map((scene, index) => (
              <option key={`${scene.id}:${index}`} value={scene.id}>
                {scene.title} ({scene.id})
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="sf-preview-button"
          onClick={handleStart}
        >
          <Play size={17} />

          {activeSession ? "New Preview" : "Start Preview"}
        </button>
      </section>

      {/* SAVED DATA NOTICE */}

      <p className="sf-preview-saved-notice">
        Preview uses saved game data. Changes made in the editor require a new
        or refreshed snapshot.
      </p>

      {/* ERROR MESSAGES */}

      {issues.length > 0 && (
        <section className="sf-preview-notice sf-preview-danger" role="alert">
          <strong>Unable to complete action</strong>

          {issues.map((issue, index) => (
            <p key={`${issue.code}:${index}`}>{issue.message}</p>
          ))}

          <button
            type="button"
            className="sf-preview-button sf-preview-secondary"
            onClick={clearIssues}
          >
            Dismiss
          </button>
        </section>
      )}

      {/* STALE SNAPSHOT */}

      {isStale && (
        <section className="sf-preview-notice" role="status">
          <AlertTriangle size={20} />

          <div>
            <strong>Snapshot is outdated</strong>

            <p>
              The saved game has changed. Refresh to preview the latest version.
            </p>
          </div>
        </section>
      )}

      {/* ACTIVE PREVIEW */}

      {activeSession ? (
        <>
          <section className="sf-preview-session-bar">
            <div>
              <span>Session status: </span>

              <strong
                className={
                  `sf-preview-status ` + `sf-status-${activeSession.status}`
                }
                role="status"
              >
                {activeSession.status}
              </strong>
            </div>

            <div>Mode: {activeSession.mode}</div>

            <div>Restarts: {activeSession.restartCount}</div>

            <div className="sf-preview-actions">
              <button
                type="button"
                className="sf-preview-button sf-preview-secondary"
                onClick={handleRestart}
              >
                <RotateCcw size={16} />
                Restart
              </button>

              <button
                type="button"
                className="sf-preview-button sf-preview-secondary"
                onClick={handleRefresh}
              >
                <RefreshCw size={16} />
                Refresh Snapshot
              </button>

              <button
                type="button"
                className="sf-preview-button sf-preview-secondary"
                aria-pressed={showDebugger}
                onClick={() => setShowDebugger((current) => !current)}
              >
                <Bug size={16} />

                {showDebugger ? "Hide Debugger" : "Show Debugger"}
              </button>

              <button
                type="button"
                className="sf-preview-button sf-preview-secondary"
                onClick={handleStop}
              >
                Stop
              </button>
            </div>
          </section>

          <div
            className={`sf-preview-workspace ${
              showDebugger ? "" : "sf-debug-hidden"
            }`}
          >
            <div className="sf-preview-main">
              <PreviewPlayer session={activeSession} />
            </div>

            {showDebugger && (
              <RuntimeDebugPanel
                key={`${activeSession.id}:` + `${activeSession.restartCount}`}
                session={activeSession}
              />
            )}
          </div>
        </>
      ) : (
        <div className="sf-preview-placeholder">
          <Play size={48} />

          <h2>Ready to preview</h2>

          <p>
            Select a preview mode and start scene, then click Start Preview.
          </p>
        </div>
      )}
    </div>
  );
}

// ==========================================
// ROUTE COMPONENT
// ==========================================

export default function PreviewPage() {
  const { gameId } = useParams<{
    gameId: string;
  }>();

  const [searchParams] = useSearchParams();

  if (!gameId) {
    return (
      <div className="admin-empty-state">
        <AlertTriangle size={42} />

        <h2>Invalid preview route</h2>

        <Link to="/admin/games">Back to Games</Link>
      </div>
    );
  }

  const isSimulator = searchParams.get("simulator") === "1";

  if (isSimulator) {
    return (
      <SimulatorPreviewWorkspace key={`simulator:${gameId}`} gameId={gameId} />
    );
  }

  return (
    <PreviewWorkspace
      key={`${gameId}:${searchParams.toString()}`}
      gameId={gameId}
    />
  );
}
