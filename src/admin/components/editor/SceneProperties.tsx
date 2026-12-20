import { useState } from "react";
import type { FormEvent } from "react";

import { Save, Copy, Trash2, Flag, Layers } from "lucide-react";

import type { Game, GameScene } from "../../../types/game";

import type { SceneFormData } from "../../types/admin";

import ChoiceEditor from "./ChoiceEditor";
import MediaAssignment from "../media/MediaAssignment";
import InteractionEditor from "./InteractionEditor";
import PreviewLaunchButton from "../../preview/components/PreviewLaunchButton";
import MediaDisplaySettings from "../media/MediaDisplaySettings";
// ==========================================
// COMPONENT PROPS
// ==========================================

interface ScenePropertiesProps {
  game: Game;
  scene: GameScene;
  isStartScene: boolean;

  onSave: (data: SceneFormData) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSetStart: () => void;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function SceneProperties({
  game,
  scene,
  isStartScene,
  onSave,
  onDuplicate,
  onDelete,
  onSetStart,
}: ScenePropertiesProps) {
  const [title, setTitle] = useState(scene.title);

  const [description, setDescription] = useState(scene.description);

  const [error, setError] = useState("");

  const [saved, setSaved] = useState(false);

  const isDirty = title !== scene.title || description !== scene.description;

  // ========================================
  // SAVE SCENE
  // ========================================

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSaved(false);

    const normalizedTitle = title.trim();

    const normalizedDescription = description.trim();

    if (!normalizedTitle) {
      setError("Scene title is required.");
      return;
    }

    if (normalizedTitle.length > 100) {
      setError("Scene title must not exceed 100 characters.");
      return;
    }

    if (normalizedDescription.length > 5000) {
      setError("Description must not exceed 5000 characters.");
      return;
    }

    try {
      onSave({
        title: normalizedTitle,
        description: normalizedDescription,
      });

      setTitle(normalizedTitle);

      setDescription(normalizedDescription);

      setSaved(true);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save scene.",
      );
    }
  }

  // ========================================
  // RESET FORM
  // ========================================

  function handleReset() {
    setTitle(scene.title);
    setDescription(scene.description);
    setError("");
    setSaved(false);
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="editor-properties">
      {/* SCENE HEADER */}

      <div className="editor-properties-heading">
        <div>
          <span className="admin-eyebrow">SCENE EDITOR</span>

          <h2>Scene Properties</h2>

          <p>
            Configure the content, media and branching choices of this scene.
          </p>
        </div>

        <div className="editor-property-actions">
          <button
            type="button"
            className="admin-icon-button"
            title="Duplicate scene"
            aria-label="Duplicate scene"
            disabled={isDirty}
            onClick={onDuplicate}
          >
            <Copy size={18} />
          </button>

          <button
            type="button"
            className="admin-icon-button admin-icon-button-danger"
            title="Delete scene"
            aria-label="Delete scene"
            onClick={onDelete}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* GENERAL INFORMATION */}

      <form className="editor-property-card" onSubmit={handleSubmit}>
        <div className="editor-property-card-heading">
          <Layers size={20} />

          <h3>General Information</h3>
        </div>

        <div className="admin-form-field">
          <label htmlFor="scene-id">Scene ID</label>

          <input id="scene-id" type="text" value={scene.id} readOnly />

          <small>Unique identifier used by the game engine.</small>
        </div>

        <div className="admin-form-field">
          <label htmlFor="scene-title">Scene Title</label>

          <input
            id="scene-title"
            type="text"
            value={title}
            required
            maxLength={100}
            placeholder="Enter scene title"
            onChange={(event) => {
              setTitle(event.target.value);
              setSaved(false);
              setError("");
            }}
          />

          <span className="admin-form-counter">{title.length}/100</span>
        </div>

        <div className="admin-form-field">
          <label htmlFor="scene-description">Scene Description</label>

          <textarea
            id="scene-description"
            value={description}
            rows={7}
            maxLength={5000}
            placeholder="Describe what happens in this scene..."
            onChange={(event) => {
              setDescription(event.target.value);
              setSaved(false);
              setError("");
            }}
          />

          <span className="admin-form-counter">{description.length}/5000</span>
        </div>

        {error && (
          <p className="admin-form-error" role="alert">
            {error}
          </p>
        )}

        <div className="editor-property-footer">
          <span className="editor-save-status" role="status">
            {isDirty
              ? "Unsaved changes"
              : saved
                ? "Changes saved to workspace"
                : "No pending changes"}
          </span>

          <div className="editor-property-actions">
            <button
              type="button"
              className="admin-button admin-button-secondary"
              disabled={!isDirty}
              onClick={handleReset}
            >
              Reset
            </button>

            <button
              type="submit"
              className="admin-button admin-button-primary"
              disabled={!isDirty || !title.trim()}
            >
              <Save size={17} />
              Save Changes
            </button>
          </div>
        </div>
      </form>

      {/* START SCENE CONFIGURATION */}

      <section className="editor-property-card">
        <div className="editor-property-card-heading">
          <Flag size={20} />

          <h3>Start Scene</h3>
        </div>

        <p>
          The start scene is the first scene displayed when a player starts the
          game.
        </p>

        {isStartScene ? (
          <div className="editor-start-scene-status">
            <Flag size={18} />

            <strong>This is the current start scene.</strong>
          </div>
        ) : (
          <p>This scene is not currently configured as the starting point.</p>
        )}

        <button
          type="button"
          className="admin-button admin-button-secondary"
          disabled={isStartScene}
          onClick={onSetStart}
        >
          <Flag size={17} />

          {isStartScene ? "Current Start Scene" : "Set as Start Scene"}
        </button>
      </section>
      <div className="sf-scene-preview-actions">
        <PreviewLaunchButton
          gameId={game.id}
          startSceneId={scene.id}
          mode="draft"
          autoStart={true}
          returnTo="editor"
          hasUnsavedChanges={isDirty}
        />

        <p className="sf-scene-preview-hint">
          Test this scene without changing the game's default start scene.
        </p>
      </div>

      {/* SCENE MEDIA ASSIGNMENT */}

      <MediaAssignment
        key={`media-${scene.id}`}
        gameId={game.id}
        nodeId={scene.id}
        nodeType="scene"
        media={scene.media}
      />
      <MediaDisplaySettings
        key={`display-${scene.id}-${scene.media?.url ?? "empty"}`}
        gameId={game.id}
        sceneId={scene.id}
        media={scene.media}
      />

      {/* INTERACTION CONFIGURATION */}

      <InteractionEditor
        key={JSON.stringify([scene.id, scene.media?.type, scene.media?.url])}
        gameId={game.id}
        scene={scene}
      />

      {/* CHOICE MANAGEMENT */}

      <ChoiceEditor key={scene.id} game={game} scene={scene} />
    </section>
  );
}
