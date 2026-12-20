import { useMemo, useState } from "react";

import {
  Film,
  Clapperboard,
  Smartphone,
  Monitor,
  Square,
  Video,
  Clock,
  Layers,
  Download,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import { useGameStore } from "../stores/useGameStore";
import { resolveStoryPaths } from "../utils/storyPathResolver";

import "../styles/PromotionalStudio.css";

type VideoAspectRatio = "16:9" | "9:16" | "1:1";
type VideoResolution = "720p" | "1080p";

export default function PromotionalStudioPage() {
  // ========================================
  // GAME DATA
  // ========================================

  const games = useGameStore((state) => state.games);

  // ========================================
  // STATE
  // ========================================

  const [selectedGameId, setSelectedGameId] = useState("");
  const [selectedEndingId, setSelectedEndingId] = useState("");
  const [selectedPathId, setSelectedPathId] = useState("");

  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>("16:9");

  const [resolution, setResolution] = useState<VideoResolution>("1080p");

  const [duration, setDuration] = useState(30);

  const [includeTitle, setIncludeTitle] = useState(true);
  const [includeEnding, setIncludeEnding] = useState(true);
  const [includeStats, setIncludeStats] = useState(true);

  // ========================================
  // SELECTED GAME
  // ========================================

  const selectedGame = useMemo(
    () => games.find((game) => game.id === selectedGameId),
    [games, selectedGameId],
  );

  // ========================================
  // SELECTED ENDING
  // ========================================

  const selectedEnding = useMemo(
    () =>
      selectedGame?.endings.find((ending) => ending.id === selectedEndingId),
    [selectedGame, selectedEndingId],
  );

  // ========================================
  // STORY PATH RESOLVER
  // ========================================

  const availablePaths = useMemo(() => {
    if (!selectedGame || !selectedEnding) {
      return [];
    }

    try {
      return resolveStoryPaths(selectedGame, selectedEnding.id);
    } catch (error) {
      console.error("Story path resolution failed:", error);

      return [];
    }
  }, [selectedGame, selectedEnding]);

  const selectedPath = availablePaths.find(
    (path) => path.id === selectedPathId,
  );

  const activePath = selectedPath ?? availablePaths[0];

  // ========================================
  // VIDEO DIMENSIONS
  // ========================================

  const dimensions = useMemo(() => {
    const height = resolution === "1080p" ? 1080 : 720;

    if (aspectRatio === "9:16") {
      return {
        width: Math.round((height * 9) / 16),
        height,
      };
    }

    if (aspectRatio === "1:1") {
      return {
        width: height,
        height,
      };
    }

    return {
      width: Math.round((height * 16) / 9),
      height,
    };
  }, [aspectRatio, resolution]);

  // ========================================
  // CONFIGURATION VALIDATION
  // ========================================

  const canConfigure = Boolean(selectedGame && selectedEnding && activePath);

  // ========================================
  // HANDLERS
  // ========================================

  function handleSelectGame(gameId: string) {
    setSelectedGameId(gameId);

    // Reset dependent selections.
    setSelectedEndingId("");
    setSelectedPathId("");
  }

  function handleSelectEnding(endingId: string) {
    setSelectedEndingId(endingId);

    // Reset path when ending changes.
    setSelectedPathId("");
  }

  function handleContinue() {
    if (!selectedGame || !selectedEnding || !activePath) {
      return;
    }

    const configuration = {
      game: selectedGame,
      ending: selectedEnding,
      path: activePath,

      aspectRatio,
      resolution,
      dimensions,
      duration,

      includeTitle,
      includeEnding,
      includeStats,
    };

    console.info("Promotional video configuration:", configuration);

    alert(
      `Story Path selected successfully!\n` +
        `${activePath.sceneCount} scenes will be prepared for rendering.`,
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="admin-page promotional-studio">
      {/* PAGE HEADER */}

      <div className="admin-page-heading promotional-heading">
        <div>
          <span className="admin-eyebrow">CONTENT CREATION</span>

          <h1>Promotional Video Studio</h1>

          <p>
            Transform your interactive games into promotional videos ready to
            share across social platforms.
          </p>
        </div>

        <div className="promotional-heading-icon">
          <Clapperboard size={34} />
        </div>
      </div>

      <div className="promotional-workspace">
        <section className="promotional-main">
          {/* ========================================
              01. GAME SELECTION
          ======================================== */}

          <div className="promotional-card">
            <div className="promotional-card-heading">
              <div className="promotional-step">01</div>

              <div>
                <h2>Select your game</h2>

                <p>Choose an existing ScenarioForge project.</p>
              </div>
            </div>

            {games.length === 0 ? (
              <div className="promotional-empty">
                <Film size={30} />

                <p>No games available. Create a game first.</p>
              </div>
            ) : (
              <div className="promotional-game-grid">
                {games.map((game) => {
                  const active = selectedGameId === game.id;

                  return (
                    <button
                      type="button"
                      key={game.id}
                      className={`promotional-game-option ${
                        active ? "is-selected" : ""
                      }`}
                      onClick={() => handleSelectGame(game.id)}
                    >
                      <div className="promotional-game-icon">
                        <Film size={22} />
                      </div>

                      <div className="promotional-game-info">
                        <strong>{game.title}</strong>

                        <span>
                          {game.scenes.length} scenes · {game.endings.length}{" "}
                          endings
                        </span>
                      </div>

                      {active && (
                        <CheckCircle2
                          size={20}
                          className="promotional-selected-icon"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ========================================
              02. ENDING SELECTION
          ======================================== */}

          <div className="promotional-card">
            <div className="promotional-card-heading">
              <div className="promotional-step">02</div>

              <div>
                <h2>Choose story ending</h2>

                <p>
                  Select the ending you want to feature in your promotional
                  video.
                </p>
              </div>
            </div>

            {!selectedGame ? (
              <div className="promotional-placeholder">
                Select a game to view its available endings.
              </div>
            ) : selectedGame.endings.length === 0 ? (
              <div className="promotional-placeholder">
                This game does not have any endings yet.
              </div>
            ) : (
              <div className="promotional-ending-grid">
                {selectedGame.endings.map((ending) => {
                  const active = selectedEndingId === ending.id;

                  return (
                    <button
                      type="button"
                      key={ending.id}
                      className={`promotional-ending-option ${
                        active ? "is-selected" : ""
                      }`}
                      onClick={() => handleSelectEnding(ending.id)}
                    >
                      <div className="promotional-ending-top">
                        <span className="promotional-rank">
                          RANK {ending.rank}
                        </span>

                        {active && <CheckCircle2 size={18} />}
                      </div>

                      <strong>{ending.title}</strong>

                      <span>{ending.description}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ========================================
              03. STORY PATH SELECTION
          ======================================== */}

          <div className="promotional-card">
            <div className="promotional-card-heading">
              <div className="promotional-step">03</div>

              <div>
                <h2>Select story path</h2>

                <p>Choose a valid route leading to your selected ending.</p>
              </div>
            </div>

            {!selectedEnding ? (
              <div className="promotional-placeholder">
                Select an ending to discover available story paths.
              </div>
            ) : availablePaths.length === 0 ? (
              <div className="promotional-placeholder">
                No valid route reaches this ending. Check your scene connections
                and choice conditions.
              </div>
            ) : (
              <>
                <div className="promotional-path-count">
                  <CheckCircle2 size={16} />
                  {availablePaths.length} valid path
                  {availablePaths.length > 1 ? "s" : ""} found
                </div>

                <div className="promotional-path-list">
                  {availablePaths.map((path, index) => {
                    const active = activePath?.id === path.id;

                    return (
                      <button
                        type="button"
                        key={path.id}
                        className={`promotional-path-option ${
                          active ? "is-selected" : ""
                        }`}
                        onClick={() => setSelectedPathId(path.id)}
                      >
                        <div className="promotional-path-header">
                          <strong>Story Path {index + 1}</strong>

                          {active && <CheckCircle2 size={18} />}
                        </div>

                        <div className="promotional-path-scenes">
                          {path.steps.map((step, stepIndex) => (
                            <div
                              key={`${path.id}-${step.scene.id}-${stepIndex}`}
                              className="promotional-path-step"
                            >
                              <span>{stepIndex + 1}</span>

                              <div>
                                <strong>{step.scene.title}</strong>

                                <small>
                                  Choice: {step.selectedChoice.text}
                                </small>
                              </div>
                            </div>
                          ))}

                          <div className="promotional-path-ending">
                            <CheckCircle2 size={15} />

                            {path.ending.title}
                          </div>
                        </div>

                        <div className="promotional-path-footer">
                          <span>{path.sceneCount} scenes</span>

                          <span>Rank {path.ending.rank}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* ========================================
              04. VIDEO FORMAT
          ======================================== */}

          <div className="promotional-card">
            <div className="promotional-card-heading">
              <div className="promotional-step">04</div>

              <div>
                <h2>Video format</h2>

                <p>Select the aspect ratio for your target platform.</p>
              </div>
            </div>

            <div className="promotional-format-grid">
              <button
                type="button"
                className={`promotional-format-option ${
                  aspectRatio === "16:9" ? "is-selected" : ""
                }`}
                onClick={() => setAspectRatio("16:9")}
              >
                <Monitor size={25} />

                <strong>Landscape</strong>

                <span>16:9 · YouTube</span>
              </button>

              <button
                type="button"
                className={`promotional-format-option ${
                  aspectRatio === "9:16" ? "is-selected" : ""
                }`}
                onClick={() => setAspectRatio("9:16")}
              >
                <Smartphone size={25} />

                <strong>Portrait</strong>

                <span>9:16 · TikTok / Reels</span>
              </button>

              <button
                type="button"
                className={`promotional-format-option ${
                  aspectRatio === "1:1" ? "is-selected" : ""
                }`}
                onClick={() => setAspectRatio("1:1")}
              >
                <Square size={25} />

                <strong>Square</strong>

                <span>1:1 · Social Media</span>
              </button>
            </div>
          </div>

          {/* ========================================
              05. VIDEO SETTINGS
          ======================================== */}

          <div className="promotional-card">
            <div className="promotional-card-heading">
              <div className="promotional-step">05</div>

              <div>
                <h2>Video settings</h2>

                <p>Configure the output quality and video duration.</p>
              </div>
            </div>

            <div className="promotional-settings-grid">
              <label className="promotional-field">
                <span>
                  <Video size={16} />
                  Resolution
                </span>

                <select
                  value={resolution}
                  onChange={(event) =>
                    setResolution(event.target.value as VideoResolution)
                  }
                >
                  <option value="720p">720p HD</option>

                  <option value="1080p">1080p Full HD</option>
                </select>
              </label>

              <label className="promotional-field">
                <span>
                  <Clock size={16} />
                  Target duration
                </span>

                <select
                  value={duration}
                  onChange={(event) => setDuration(Number(event.target.value))}
                >
                  <option value={15}>15 seconds</option>

                  <option value={30}>30 seconds</option>

                  <option value={45}>45 seconds</option>

                  <option value={60}>60 seconds</option>

                  <option value={90}>90 seconds</option>
                </select>
              </label>
            </div>

            <div className="promotional-dimensions">
              Output dimensions:
              <strong>
                {dimensions.width} × {dimensions.height}
              </strong>
            </div>
          </div>

          {/* ========================================
              06. CONTENT OPTIONS
          ======================================== */}

          <div className="promotional-card">
            <div className="promotional-card-heading">
              <div className="promotional-step">06</div>

              <div>
                <h2>Content options</h2>

                <p>Choose which elements appear in your video.</p>
              </div>
            </div>

            <div className="promotional-toggles">
              <label>
                <input
                  type="checkbox"
                  checked={includeTitle}
                  onChange={(event) => setIncludeTitle(event.target.checked)}
                />

                <span>
                  <strong>Opening title</strong>

                  <small>Show the game title at the beginning.</small>
                </span>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={includeStats}
                  onChange={(event) => setIncludeStats(event.target.checked)}
                />

                <span>
                  <strong>Game statistics</strong>

                  <small>Display relevant player statistics.</small>
                </span>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={includeEnding}
                  onChange={(event) => setIncludeEnding(event.target.checked)}
                />

                <span>
                  <strong>Ending showcase</strong>

                  <small>Highlight the selected ending and its rank.</small>
                </span>
              </label>
            </div>
          </div>
        </section>

        {/* ========================================
            CONFIGURATION SUMMARY
        ======================================== */}

        <aside className="promotional-summary">
          <div className="promotional-summary-header">
            <Sparkles size={19} />

            <strong>Video Configuration</strong>
          </div>

          {/* PREVIEW */}

          <div className="promotional-preview">
            <div
              className={`promotional-preview-screen ratio-${aspectRatio.replace(
                ":",
                "-",
              )}`}
            >
              {selectedEnding?.media?.url ? (
                selectedEnding.media.type === "image" ? (
                  <img
                    src={selectedEnding.media.url}
                    alt={selectedEnding.title}
                  />
                ) : (
                  <video
                    src={selectedEnding.media.url}
                    muted
                    playsInline
                    preload="metadata"
                  />
                )
              ) : (
                <Film size={34} />
              )}

              <div className="promotional-preview-overlay">
                <span>VIDEO PREVIEW</span>

                <strong>{selectedGame?.title || "Your Game Title"}</strong>
              </div>
            </div>
          </div>

          {/* CONFIGURATION DETAILS */}

          <div className="promotional-summary-details">
            <div>
              <span>Game</span>

              <strong>{selectedGame?.title || "Not selected"}</strong>
            </div>

            <div>
              <span>Ending</span>

              <strong>{selectedEnding?.title || "Not selected"}</strong>
            </div>

            <div>
              <span>Story Path</span>

              <strong>
                {activePath
                  ? `${activePath.sceneCount} scenes`
                  : "Not selected"}
              </strong>
            </div>

            <div>
              <span>Aspect ratio</span>

              <strong>{aspectRatio}</strong>
            </div>

            <div>
              <span>Resolution</span>

              <strong>{resolution}</strong>
            </div>

            <div>
              <span>Duration</span>

              <strong>{duration} seconds</strong>
            </div>

            <div>
              <span>Scenes available</span>

              <strong>{selectedGame?.scenes.length ?? 0}</strong>
            </div>
          </div>

          {/* STATUS */}

          <div className="promotional-summary-status">
            {canConfigure ? (
              <>
                <CheckCircle2 size={17} />
                Configuration ready
              </>
            ) : (
              <>
                <Layers size={17} />
                Complete the required selections
              </>
            )}
          </div>

          {/* CONTINUE */}

          <button
            type="button"
            className="admin-button admin-button-primary promotional-generate-button"
            disabled={!canConfigure}
            onClick={handleContinue}
          >
            <Download size={18} />
            Continue to Rendering
          </button>

          <p className="promotional-summary-note">
            Your original game data will remain unchanged.
          </p>
        </aside>
      </div>
    </div>
  );
}
