import { useState, useEffect, useRef } from "react";
import "../styles/AdaptiveGameStage.css";
import "../styles/MediaPlayer.css";
import "../styles/PlayerDisplayMode.css";

import { GameEngine } from "../engine/GameEngine";

import type { Game } from "../types/game";

import { useMediaPreload } from "../hooks/useMediaPreload";

import { useFullscreen } from "../hooks/useFullscreen";

import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";

import InteractiveStage from "./InteractiveStage";

import ResultScreen from "./ResultScreen";

import FullscreenButton from "./FullscreenButton";

import KeyboardHints from "./KeyboardHints";

import SceneAnnouncer from "./SceneAnnouncer";

import type { RuntimeStateInput } from "../admin/preview/debug/types";

interface GamePlayerProps {
  game: Game;

  onFinished?: () => void;

  onRestart?: () => void;

  onStateChange?: (state: RuntimeStateInput) => void;
}

export default function GamePlayer({
  game,
  onFinished,
  onRestart,
  onStateChange,
}: GamePlayerProps) {
  const [engine] = useState(() => new GameEngine(game));

  const [state, setState] = useState(() => engine.getState());

  const finishedNotifiedRef = useRef(false);

  const [error, setError] = useState<string | null>(null);

  const [sessionId, setSessionId] = useState(0);

  const displayMode = game.displayMode ?? "landscape";

  const isPortrait = displayMode === "portrait";

  const { containerRef, isExpanded, isImmersive, toggleFullscreen } =
    useFullscreen<HTMLDivElement>();

  // ========================================
  // STATE CHANGE NOTIFICATION
  // ========================================

  useEffect(() => {
    if (!onStateChange) {
      return;
    }

    onStateChange({
      currentNodeId: state.currentNodeId,
      stats: state.stats,
      history: state.history,
      isFinished: state.isFinished,
    });
  }, [state, onStateChange]);

  // ========================================
  // FINISH NOTIFICATION
  // ========================================

  useEffect(() => {
    if (!state.isFinished) {
      finishedNotifiedRef.current = false;
      return;
    }

    if (finishedNotifiedRef.current) {
      return;
    }

    finishedNotifiedRef.current = true;

    onFinished?.();
  }, [state.isFinished, onFinished]);

  // ========================================
  // KEYBOARD SHORTCUTS
  // ========================================

  useKeyboardShortcuts(
    {
      f: () => {
        void toggleFullscreen();
      },
    },
    {
      enabled: true,
      allowRepeat: false,
    },
  );

  // ========================================
  // GAME ACTIONS
  // ========================================

  function handleChoose(choiceId: string) {
    try {
      engine.choose(choiceId);

      setState(engine.getState());

      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể xử lý lựa chọn.",
      );
    }
  }

  function handleRestart() {
    if (onRestart) {
      onRestart();
      return;
    }

    engine.restart();

    setState(engine.getState());

    setSessionId((previous) => previous + 1);

    setError(null);
  }

  // ========================================
  // CURRENT GAME NODE
  // ========================================

  const scene = engine.getCurrentScene();

  const ending = engine.getCurrentEnding();

  useMediaPreload(game, scene);

  const announcement = ending
    ? `Trò chơi kết thúc. Kết quả: ${ending.title}.`
    : scene
      ? `Tình huống mới: ${scene.title}.`
      : "";

  // ========================================
  // ROOT CLASS
  // ========================================

  const rootClassName = [
    "cinema-app",
    isPortrait ? "player-mode-portrait" : "player-mode-landscape",
  ].join(" ");

  // ========================================
  // RENDER
  // ========================================

  return (
    <main className={rootClassName}>
      <SceneAnnouncer message={announcement} />

      {/* HEADER */}

      <header className="cinema-header">
        <div className="cinema-brand">
          <div className="cinema-logo">S</div>

          <div>
            <strong>SCENARIOFORGE</strong>

            <span>INTERACTIVE EXPERIENCE</span>
          </div>
        </div>

        <button
          type="button"
          className="cinema-restart-top"
          onClick={handleRestart}
        >
          ↻ Chơi lại
        </button>
      </header>

      {/* GAME TITLE */}

      <div className="cinema-game-title">
        <h1>{game.title}</h1>

        <p>{game.description}</p>
      </div>

      {/* PLAYER FRAME */}

      <div
        ref={containerRef}
        className={[
          "player-container",
          isPortrait ? "player-frame-portrait" : "player-frame-landscape",
          isExpanded ? "is-expanded" : "",
          isImmersive ? "is-immersive" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {/* TOOLBAR */}

        <div className="player-toolbar">
          <div className="player-toolbar-title">
            <span className="player-status-dot" />

            <span>{game.title}</span>
          </div>

          <div className="player-toolbar-actions">
            <button
              type="button"
              className="player-restart-button"
              onClick={handleRestart}
              title="Chơi lại"
              aria-label="Chơi lại"
            >
              ↻
            </button>

            <FullscreenButton
              isExpanded={isExpanded}
              onToggle={() => void toggleFullscreen()}
            />
          </div>
        </div>

        <KeyboardHints />

        {/* GAME CONTENT */}

        <div className="player-content">
          {state.isFinished && ending ? (
            <ResultScreen
              key={`${sessionId}-${ending.id}`}
              ending={ending}
              stats={state.stats}
              definitions={game.stats}
              onRestart={handleRestart}
            />
          ) : scene ? (
            <InteractiveStage
              key={`${sessionId}-${scene.id}`}
              scene={scene}
              stats={state.stats}
              definitions={game.stats}
              onChoose={handleChoose}
            />
          ) : (
            <p className="game-error">Không tìm thấy tình huống hiện tại.</p>
          )}

          {error && (
            <p className="game-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* FOOTER */}

      <footer className="cinema-footer">
        <span>YOUR CHOICES SHAPE THE STORY</span>

        <span>POWERED BY SCENARIOFORGE</span>
      </footer>
    </main>
  );
}
