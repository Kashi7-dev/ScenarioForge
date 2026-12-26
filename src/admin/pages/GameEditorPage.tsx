import { useState } from "react";
import "../styles/DisplaySettings.css";
import {
  ArrowLeft,
  Layers,
  Flag,
  BarChart3,
  Image,
  Gamepad2,
  Plus,
  ShieldCheck,
  Smartphone,
  Monitor,
  Check,
} from "lucide-react";

import { Link, useParams } from "react-router-dom";

import type { Game } from "../../types/game";

import type { EditorTab } from "../types/admin";

import { useGameStore } from "../stores/useGameStore";
import { usePersistenceStore } from "../../persistence/stores/usePersistenceStore";

import SceneList from "../components/editor/SceneList";

import SceneProperties from "../components/editor/SceneProperties";

import EndingProperties from "../components/editor/EndingProperties";

import StatsEditor from "../components/editor/StatsEditor";

import ConfirmDialog from "../components/ConfirmDialog";

import ExportGameButton from "../components/serialization/ExportGameButton";

import PublishGameButton from "../components/PublishGameButton";

import GameMediaPanel from "../components/editor/GameMediaPanel";

import ValidationPanel from "../components/editor/validation/ValidationPanel";

import useGameValidation from "../hooks/useGameValidation";

import type { ValidationIssue } from "../../validation";

import PreviewLaunchButton from "../preview/components/PreviewLaunchButton";

import "../styles/GameManagement.css";

import "../styles/GameEditor.css";
import DeviceSimulator from "../preview/components/DeviceSimulator";

interface GameEditorWorkspaceProps {
  game: Game;
}

function GameEditorWorkspace({ game }: GameEditorWorkspaceProps) {
  // =====================================
  // ZUSTAND ACTIONS
  // =====================================

  const createScene = useGameStore((state) => state.createScene);

  const updateScene = useGameStore((state) => state.updateScene);

  const deleteScene = useGameStore((state) => state.deleteScene);

  const duplicateScene = useGameStore((state) => state.duplicateScene);

  const setStartScene = useGameStore((state) => state.setStartScene);
  const setGameDisplayMode = useGameStore((state) => state.setGameDisplayMode);
  // =====================================
  // LOCAL STATE
  // =====================================

  const [activeTab, setActiveTab] = useState<EditorTab>("scenes");
  const [isDeviceSimulatorOpen, setIsDeviceSimulatorOpen] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    game.startSceneId || game.scenes[0]?.id || null,
  );

  const [deleteSceneId, setDeleteSceneId] = useState<string | null>(null);

  const validation = useGameValidation(game);

  const [requestedEndingId, setRequestedEndingId] = useState<
    string | undefined
  >(undefined);

  const saveStatus = usePersistenceStore((state) => state.saveStatus);
  const saveError = usePersistenceStore((state) => state.saveError);

  const persistenceLabel =
    saveStatus === "saving"
      ? "Saving to local storage..."
      : saveStatus === "pending"
        ? "Unsaved changes..."
        : saveStatus === "error"
          ? `Save error${saveError ? `: ${saveError}` : ""}`
          : "Saved to local storage";

  // =====================================
  // DERIVED DATA
  // =====================================

  const selectedScene =
    game.scenes.find((scene) => scene.id === selectedSceneId) ?? game.scenes[0];

  const sceneToDelete = game.scenes.find((scene) => scene.id === deleteSceneId);

  const totalChoices = game.scenes.reduce(
    (total, scene) => total + scene.choices.length,
    0,
  );

  const incomingChoiceCount = sceneToDelete
    ? game.scenes
        .filter((scene) => scene.id !== sceneToDelete.id)
        .reduce(
          (total, scene) =>
            total +
            scene.choices.filter(
              (choice) => choice.nextSceneId === sceneToDelete.id,
            ).length,
          0,
        )
    : 0;

  // =====================================
  // SCENE ACTION HANDLERS
  // =====================================

  function handleCreateScene() {
    const newSceneId = createScene(game.id);

    if (newSceneId) {
      setSelectedSceneId(newSceneId);
    }
  }

  function handleDuplicateScene() {
    if (!selectedScene) {
      return;
    }

    const newSceneId = duplicateScene(game.id, selectedScene.id);

    if (newSceneId) {
      setSelectedSceneId(newSceneId);
    }
  }

  function handleDeleteScene() {
    if (!sceneToDelete) {
      return;
    }

    const remainingScenes = game.scenes.filter(
      (scene) => scene.id !== sceneToDelete.id,
    );

    deleteScene(game.id, sceneToDelete.id);

    setSelectedSceneId(remainingScenes[0]?.id ?? null);

    setDeleteSceneId(null);
  }

  // =====================================
  // VALIDATION NAVIGATION
  // =====================================

  function handleValidationNavigate(issue: ValidationIssue): void {
    if (issue.gameId !== game.id) {
      return;
    }

    // Navigate to a scene.
    if (issue.sceneId) {
      const scene = game.scenes.find((item) => item.id === issue.sceneId);

      if (scene) {
        setSelectedSceneId(scene.id);
        setActiveTab("scenes");
        return;
      }
    }

    // Navigate to an ending.
    if (issue.endingId) {
      const ending = game.endings.find((item) => item.id === issue.endingId);

      if (ending) {
        setRequestedEndingId(ending.id);
        setActiveTab("endings");
        return;
      }
    }

    // Navigate to stat definitions.
    if (issue.category === "stat") {
      setActiveTab("stats");
    }
  }

  // =====================================
  // RENDER
  // =====================================

  return (
    <div className="admin-page game-editor-page">
      {/* GAME EDITOR HEADER */}

      <header className="editor-header">
        <Link
          to="/admin/games"
          className="admin-icon-button"
          aria-label="Back to games"
          title="Back to games"
        >
          <ArrowLeft size={20} />
        </Link>

        <div className="editor-header-info">
          <span className="admin-eyebrow">GAME EDITOR</span>

          <h1>{game.title}</h1>

          <p>{game.description || "Design your interactive game."}</p>
        </div>

        <div className="sf-page-actions">
          <PublishGameButton gameId={game.id} />

          <ExportGameButton game={game} />

          <button
            type="button"
            className="admin-button admin-button-primary sf-device-simulator-trigger"
            onClick={() => setIsDeviceSimulatorOpen(true)}
            title="Preview your game on different devices"
          >
            <Smartphone size={17} />
            Device Simulator
          </button>

          <PreviewLaunchButton
            gameId={game.id}
            mode="draft"
            autoStart={true}
            returnTo="editor"
            disabled={
              !game.scenes.some((scene) => scene.id === game.startSceneId)
            }
          />
        </div>
      </header>

      {/* EDITOR NAVIGATION */}

      <nav className="editor-navigation" aria-label="Editor sections">
        {/* SCENES TAB */}

        <button
          type="button"
          className={`editor-tab ${
            activeTab === "scenes" ? "editor-tab-active" : ""
          }`}
          aria-pressed={activeTab === "scenes"}
          onClick={() => {
            setRequestedEndingId(undefined);
            setActiveTab("scenes");
          }}
        >
          <Layers size={18} />
          Scenes
        </button>

        {/* ENDINGS TAB */}

        <button
          type="button"
          className={`editor-tab ${
            activeTab === "endings" ? "editor-tab-active" : ""
          }`}
          aria-pressed={activeTab === "endings"}
          onClick={() => setActiveTab("endings")}
        >
          <Flag size={18} />
          Endings
        </button>

        {/* STATS TAB */}

        <button
          type="button"
          className={`editor-tab ${
            activeTab === "stats" ? "editor-tab-active" : ""
          }`}
          aria-pressed={activeTab === "stats"}
          onClick={() => setActiveTab("stats")}
        >
          <BarChart3 size={18} />
          Stats
        </button>

        {/* MEDIA TAB */}

        <button
          type="button"
          className={
            activeTab === "media"
              ? "editor-tab editor-tab-active"
              : "editor-tab"
          }
          aria-pressed={activeTab === "media"}
          onClick={() => setActiveTab("media")}
        >
          <Image size={18} />
          Media
        </button>

        {/* VALIDATION TAB */}

        <button
          type="button"
          className={
            activeTab === "validation"
              ? "editor-tab editor-tab-active"
              : "editor-tab"
          }
          aria-pressed={activeTab === "validation"}
          onClick={() => setActiveTab("validation")}
        >
          <ShieldCheck size={18} />
          Validation
        </button>
      </nav>
      {/* =====================================
    PLAYER DISPLAY SETTINGS
===================================== */}

      <section className="display-settings-card">
        <div className="display-settings-heading">
          <div>
            <span className="admin-eyebrow">PLAYER CONFIGURATION</span>

            <h2>Player Display Mode</h2>

            <p>Choose how players will experience your interactive game.</p>
          </div>

          <div className="display-settings-icon">
            <Smartphone size={25} />
          </div>
        </div>

        <div className="display-mode-options">
          {/* PORTRAIT */}

          <button
            type="button"
            className={`display-mode-option ${
              (game.displayMode ?? "landscape") === "portrait"
                ? "is-selected"
                : ""
            }`}
            aria-pressed={(game.displayMode ?? "landscape") === "portrait"}
            onClick={() => setGameDisplayMode(game.id, "portrait")}
          >
            <div className="display-mode-preview portrait-preview">
              <div className="portrait-preview-screen">
                <div className="preview-video-area" />

                <div className="preview-choice-area">
                  <span />
                  <span />
                </div>
              </div>
            </div>

            <div className="display-mode-info">
              <div>
                <Smartphone size={19} />

                <strong>Portrait</strong>
              </div>

              <span>9:16 · TikTok Style</span>

              <small>
                Mobile-first vertical experience. Also works on desktop.
              </small>
            </div>

            {(game.displayMode ?? "landscape") === "portrait" && (
              <span className="display-mode-check">
                <Check size={16} />
              </span>
            )}
          </button>

          {/* LANDSCAPE */}

          <button
            type="button"
            className={`display-mode-option ${
              (game.displayMode ?? "landscape") === "landscape"
                ? "is-selected"
                : ""
            }`}
            aria-pressed={(game.displayMode ?? "landscape") === "landscape"}
            onClick={() => setGameDisplayMode(game.id, "landscape")}
          >
            <div className="display-mode-preview landscape-preview">
              <div className="landscape-preview-screen">
                <div className="landscape-preview-media" />

                <div className="landscape-preview-content">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>

            <div className="display-mode-info">
              <div>
                <Monitor size={19} />

                <strong>Landscape</strong>
              </div>

              <span>16:9 · Desktop Style</span>

              <small>
                Wide-screen experience optimized for desktop and laptop
                browsers.
              </small>
            </div>

            {(game.displayMode ?? "landscape") === "landscape" && (
              <span className="display-mode-check">
                <Check size={16} />
              </span>
            )}
          </button>
        </div>

        <div className="display-settings-notice">
          <ShieldCheck size={17} />

          <span>
            This setting is saved with your game. Published players will
            automatically use the selected display mode.
          </span>
        </div>
      </section>
      {/* =====================================
          SCENE MANAGEMENT
      ===================================== */}

      {activeTab === "scenes" && (
        <div className="editor-workspace">
          <SceneList
            scenes={game.scenes}
            selectedSceneId={selectedScene?.id ?? null}
            startSceneId={game.startSceneId}
            onSelect={setSelectedSceneId}
            onCreate={handleCreateScene}
          />

          {selectedScene ? (
            <SceneProperties
              key={selectedScene.id}
              game={game}
              scene={selectedScene}
              isStartScene={selectedScene.id === game.startSceneId}
              onSave={(data) => updateScene(game.id, selectedScene.id, data)}
              onDuplicate={handleDuplicateScene}
              onDelete={() => setDeleteSceneId(selectedScene.id)}
              onSetStart={() => setStartScene(game.id, selectedScene.id)}
            />
          ) : (
            <div className="editor-empty-workspace">
              <Layers size={60} />

              <h2>Create your first scene</h2>

              <p>Scenes are the building blocks of your interactive game.</p>

              <button
                type="button"
                className="admin-button admin-button-primary"
                onClick={handleCreateScene}
              >
                <Plus size={18} />
                Create Scene
              </button>
            </div>
          )}
        </div>
      )}

      {/* =====================================
          ENDING MANAGEMENT
      ===================================== */}

      {activeTab === "endings" && (
        <EndingProperties
          key={`${game.id}:${requestedEndingId ?? ""}`}
          game={game}
          initialEndingId={requestedEndingId}
        />
      )}

      {/* =====================================
          STATS MANAGEMENT
      ===================================== */}

      {activeTab === "stats" && <StatsEditor key={game.id} game={game} />}

      {/* =====================================
          MEDIA MANAGEMENT
      ===================================== */}

      {activeTab === "media" && <GameMediaPanel key={game.id} game={game} />}

      {/* =====================================
          VALIDATION
      ===================================== */}

      {activeTab === "validation" && (
        <ValidationPanel
          game={game}
          validation={validation}
          onNavigate={handleValidationNavigate}
        />
      )}

      {/* =====================================
          EDITOR STATUS BAR
      ===================================== */}

      <footer className="editor-status-bar">
        <span>{persistenceLabel}</span>

        <div>
          <span>{game.scenes.length} Scenes</span>

          <span>{totalChoices} Choices</span>

          <span>{game.endings.length} Endings</span>

          <span>{game.stats.length} Stats</span>
        </div>
      </footer>

      {/* =====================================
          DELETE SCENE CONFIRMATION
      ===================================== */}

      {sceneToDelete && (
        <ConfirmDialog
          title="Delete Scene?"
          confirmLabel="Delete Scene"
          message={
            `Delete "${sceneToDelete.title}"? ` +
            `Its ${sceneToDelete.choices.length} ` +
            `outgoing choices and ` +
            `${incomingChoiceCount} incoming choices ` +
            `from other scenes will be removed. ` +
            `If this is the start scene, another ` +
            `remaining scene will be selected automatically.`
          }
          onConfirm={handleDeleteScene}
          onCancel={() => setDeleteSceneId(null)}
        />
      )}
      {/* =====================================
    DEVICE SIMULATOR
===================================== */}

      {isDeviceSimulatorOpen && (
        <DeviceSimulator
          game={game}
          onClose={() => setIsDeviceSimulatorOpen(false)}
        />
      )}
    </div>
  );
}

// =====================================
// GAME EDITOR PAGE
// =====================================

export default function GameEditorPage() {
  const { gameId } = useParams<{
    gameId: string;
  }>();

  const game = useGameStore((state) =>
    state.games.find((item) => item.id === gameId),
  );

  if (!game) {
    return (
      <div className="admin-page">
        <div className="admin-empty-state">
          <Gamepad2 size={52} />

          <h2>Game not found</h2>

          <p>This game does not exist in your current workspace.</p>

          <Link to="/admin/games" className="admin-button admin-button-primary">
            <ArrowLeft size={17} />
            Back to Games
          </Link>
        </div>
      </div>
    );
  }

  return <GameEditorWorkspace key={game.id} game={game} />;
}
