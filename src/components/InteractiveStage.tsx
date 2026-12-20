import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import type { GameScene, GameStats, StatDefinition } from "../types/game";
import { resolveInteraction } from "../utils/resolveInteraction";
import MediaPlayer from "./MediaPlayer";
import DialogueBox from "./DialogueBox";
import { useSceneFocus } from "../hooks/useSceneFocus";
import { getAvailableChoices } from "../utils/choiceConditions";
interface InteractiveStageProps {
  scene: GameScene;
  stats: GameStats;
  definitions: StatDefinition[];
  onChoose: (choiceId: string) => void;
}

export default function InteractiveStage({
  scene,
  stats,
  definitions,
  onChoose,
}: InteractiveStageProps) {
  const [mediaFinished, setMediaFinished] = useState(false);

  const [mediaError, setMediaError] = useState(false);

  const [decisionReached, setDecisionReached] = useState(false);

  const [replayCount, setReplayCount] = useState(0);

  // Media configuration
  const isVideo = scene.media?.type === "video";

  // Resolve interaction configuration
  const interaction = resolveInteraction(scene);
  const availableChoices = getAvailableChoices(scene.choices, stats);

  const mustWait = interaction.trigger !== "immediate";

  const decisionTimestamp =
    interaction.trigger === "timestamp" ? interaction.timestamp : undefined;

  // Interaction lifecycle
  const showInteraction =
    !mustWait || mediaFinished || decisionReached || mediaError;
  const decisionFocusRef = useSceneFocus(
    showInteraction && !mediaError,
    scene.id,
  );

  const isWatching = !showInteraction;

  // Replay availability
  const canReplay =
    isVideo && mustWait && (mediaFinished || decisionReached) && !mediaError;
  // Replay current scene
  function handleReplay() {
    if (!canReplay) return;

    setMediaFinished(false);
    setMediaError(false);
    setDecisionReached(false);

    setReplayCount((previous) => previous + 1);
  }

  // Select an answer
  function handleChoice(choiceId: string) {
    if (!showInteraction) return;

    onChoose(choiceId);
  }
  // ==========================================
  // KEYBOARD CHOICE CONTROLS
  // ==========================================

  const choiceShortcuts = Object.fromEntries(
    availableChoices.slice(0, 26).map((choice, index) => [
      String.fromCharCode(97 + index),

      () => {
        handleChoice(choice.id);
      },
    ]),
  );

  useKeyboardShortcuts(choiceShortcuts, {
    enabled: showInteraction,
    allowRepeat: false,
  });

  // ==========================================
  // KEYBOARD REPLAY CONTROL
  // ==========================================

  useKeyboardShortcuts(
    {
      r: handleReplay,
    },
    {
      enabled: showInteraction && canReplay && scene.choices.length < 18,

      allowRepeat: false,
    },
  );

  return (
    <section
      className="cinema-stage"
      data-phase={isWatching ? "watching" : "decision"}
      data-scene-id={scene.id}
    >
      {/* Media Player */}
      <div className="cinema-media">
        <MediaPlayer
          key={`${scene.id}-${replayCount}`}
          media={scene.media}
          alt={scene.title}
          autoPlay={replayCount > 0}
          muted={replayCount > 0}
          loop={false}
          controls={isWatching}
          decisionTimestamp={decisionTimestamp}
          onDecisionReached={() => {
            setDecisionReached(true);
          }}
          onEnded={() => {
            setMediaFinished(true);
          }}
          onError={() => {
            setMediaError(true);
          }}
          onRetry={() => {
            setMediaError(false);
            setMediaFinished(false);
            setDecisionReached(false);
          }}
        />
      </div>

      {/* Cinematic gradient */}
      {showInteraction && <div className="cinema-shade" />}

      {/* HUD */}
      <div className="cinema-hud">
        <span className="cinema-scene-tag">
          <span className="cinema-dot" />
          {scene.id}
        </span>

        <div className="cinema-stats">
          {definitions.map((stat) => {
            const value = stats[stat.id] ?? stat.initialValue;

            const range = stat.max - stat.min;

            const percent =
              range > 0
                ? Math.max(0, Math.min(100, ((value - stat.min) / range) * 100))
                : 0;

            return (
              <div className="cinema-stat" key={stat.id}>
                <div className="cinema-stat-info">
                  <span>{stat.name}</span>
                  <strong>{value}</strong>
                </div>

                <div
                  className="cinema-stat-track"
                  role="progressbar"
                  aria-label={stat.name}
                  aria-valuemin={stat.min}
                  aria-valuemax={stat.max}
                  aria-valuenow={value}
                >
                  <div
                    className="cinema-stat-fill"
                    style={{
                      width: `${percent}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Watching phase */}
      {isWatching && (
        <div className="cinema-watching-indicator" role="status">
          <span className="watching-dot" />

          {replayCount > 0 ? "Đang xem lại tình huống" : "Xem tình huống"}
        </div>
      )}

      {/* Decision phase */}
      {showInteraction && (
        <div
          ref={decisionFocusRef}
          className="cinema-content cinema-reveal"
          tabIndex={-1}
          role="region"
          aria-label={`Tình huống: ${scene.title}`}
        >
          {/* Replay action */}
          {canReplay && (
            <div className="cinema-decision-actions">
              <button
                type="button"
                className="cinema-replay-button"
                onClick={handleReplay}
                aria-label="Xem lại video tình huống"
              >
                <RotateCcw size={16} />

                <span>Xem lại video</span>
              </button>
            </div>
          )}

          {/* Dialogue */}
          <DialogueBox
            key={scene.id}
            sceneId={scene.id}
            title={scene.title}
            description={scene.description}
          />

          {/* Choices */}
          {/* Choices */}
          <div className="cinema-choices">
            {availableChoices.length > 0 ? (
              availableChoices.map((choice, index) => (
                <button
                  type="button"
                  key={choice.id}
                  className="cinema-choice"
                  aria-label={`Phương án ${String.fromCharCode(
                    65 + index,
                  )}: ${choice.text}`}
                  onClick={() => handleChoice(choice.id)}
                >
                  <span className="cinema-choice-letter" aria-hidden="true">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span className="cinema-choice-text">{choice.text}</span>

                  <span className="cinema-choice-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              ))
            ) : (
              <p className="cinema-no-choices" role="status">
                Hiện tại không có phương án phù hợp.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
