import { useState } from "react";

import {
  Plus,
  GitBranch,
  Pencil,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Layers,
  Flag,
} from "lucide-react";

import type { Game, GameScene } from "../../../types/game";

import type { ChoiceFormData, ChoiceMoveDirection } from "../../types/admin";

import { useGameStore } from "../../stores/useGameStore";

import ChoiceForm from "./ChoiceForm";

import ConfirmDialog from "../ConfirmDialog";

import "../../styles/ChoiceEditor.css";

interface ChoiceEditorProps {
  game: Game;
  scene: GameScene;
}

type EditorState =
  | { mode: "closed" }
  | { mode: "create" }
  | {
      mode: "edit";
      choiceId: string;
    };

export default function ChoiceEditor({ game, scene }: ChoiceEditorProps) {
  const createChoice = useGameStore((state) => state.createChoice);

  const updateChoice = useGameStore((state) => state.updateChoice);

  const deleteChoice = useGameStore((state) => state.deleteChoice);

  const duplicateChoice = useGameStore((state) => state.duplicateChoice);

  const moveChoice = useGameStore((state) => state.moveChoice);

  const [editor, setEditor] = useState<EditorState>({
    mode: "closed",
  });

  const [deleteChoiceId, setDeleteChoiceId] = useState<string | null>(null);

  const [error, setError] = useState("");

  const isEditing = editor.mode !== "closed";

  const editingChoice =
    editor.mode === "edit"
      ? scene.choices.find((choice) => choice.id === editor.choiceId)
      : undefined;

  const choiceToDelete = scene.choices.find(
    (choice) => choice.id === deleteChoiceId,
  );

  function closeEditor() {
    setEditor({ mode: "closed" });
  }

  function getDestination(nodeId: string) {
    const targetScene = game.scenes.find((item) => item.id === nodeId);

    if (targetScene) {
      return {
        title: targetScene.title,
        type: "scene" as const,
      };
    }

    const targetEnding = game.endings.find((item) => item.id === nodeId);

    if (targetEnding) {
      return {
        title: targetEnding.title,
        type: "ending" as const,
      };
    }

    return {
      title: "Missing destination",
      type: "invalid" as const,
    };
  }

  function handleSave(data: ChoiceFormData) {
    if (editor.mode === "create") {
      createChoice(game.id, scene.id, data);
    }

    if (editor.mode === "edit") {
      updateChoice(game.id, scene.id, editor.choiceId, data);
    }

    setError("");
    closeEditor();
  }

  function handleDuplicate(choiceId: string) {
    try {
      duplicateChoice(game.id, scene.id, choiceId);

      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to duplicate choice.",
      );
    }
  }

  function handleMove(choiceId: string, direction: ChoiceMoveDirection) {
    try {
      moveChoice(game.id, scene.id, choiceId, direction);

      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to move choice.",
      );
    }
  }

  function handleDelete() {
    if (!choiceToDelete) {
      return;
    }

    try {
      deleteChoice(game.id, scene.id, choiceToDelete.id);

      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to delete choice.",
      );
    } finally {
      setDeleteChoiceId(null);
    }
  }

  return (
    <section className="editor-property-card choice-editor">
      <div className="choice-editor-header">
        <div className="choice-editor-title">
          <GitBranch size={20} />

          <h3>Choices ({scene.choices.length})</h3>
        </div>

        <button
          type="button"
          className="admin-button admin-button-primary"
          disabled={isEditing}
          onClick={() => {
            setError("");
            setEditor({ mode: "create" });
          }}
        >
          <Plus size={17} />
          Add Choice
        </button>
      </div>

      <p className="editor-section-description">
        Define the available decisions and connect this scene to other nodes.
      </p>

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      {scene.choices.length === 0 && !isEditing && (
        <div className="editor-placeholder">
          <GitBranch size={34} />

          <strong>No choices yet</strong>

          <span>Add a choice to create a branching path.</span>
        </div>
      )}

      <div className="choice-list">
        {scene.choices.map((choice, index) => {
          const destination = getDestination(choice.nextSceneId);

          const effectEntries = Object.entries(choice.effects).filter(
            ([, value]) => value !== 0,
          );

          return (
            <article className="choice-item" key={choice.id}>
              <div className="choice-item-header">
                <span className="choice-letter">
                  {index < 26 ? String.fromCharCode(65 + index) : index + 1}
                </span>

                <strong className="choice-item-text">{choice.text}</strong>
              </div>

              <div
                className={
                  `choice-destination ` +
                  `choice-destination-${destination.type}`
                }
              >
                <ArrowRight size={16} />

                {destination.type === "ending" ? (
                  <Flag size={16} />
                ) : (
                  <Layers size={16} />
                )}

                <span>{destination.title}</span>
              </div>

              <div className="choice-effect-tags">
                {effectEntries.length === 0 ? (
                  <span className="choice-effect-neutral">No stat changes</span>
                ) : (
                  effectEntries.map(([statId, value]) => {
                    const stat = game.stats.find((item) => item.id === statId);

                    return (
                      <span
                        key={statId}
                        className={
                          `choice-effect-tag ` +
                          (value > 0
                            ? "choice-effect-positive"
                            : "choice-effect-negative")
                        }
                      >
                        {stat?.name ?? statId} {value > 0 ? "+" : ""}
                        {value}
                      </span>
                    );
                  })
                )}
              </div>

              <div className="choice-item-actions">
                <div className="choice-reorder-actions">
                  <button
                    type="button"
                    className="admin-icon-button"
                    aria-label={`Move choice ${index + 1} up`}
                    title="Move up"
                    disabled={index === 0 || isEditing}
                    onClick={() => handleMove(choice.id, "up")}
                  >
                    <ArrowUp size={17} />
                  </button>

                  <button
                    type="button"
                    className="admin-icon-button"
                    aria-label={`Move choice ${index + 1} down`}
                    title="Move down"
                    disabled={index === scene.choices.length - 1 || isEditing}
                    onClick={() => handleMove(choice.id, "down")}
                  >
                    <ArrowDown size={17} />
                  </button>
                </div>

                <div className="choice-edit-actions">
                  <button
                    type="button"
                    className="admin-icon-button"
                    title="Edit choice"
                    aria-label={`Edit choice ${index + 1}`}
                    disabled={isEditing}
                    onClick={() => {
                      setError("");

                      setEditor({
                        mode: "edit",
                        choiceId: choice.id,
                      });
                    }}
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    className="admin-icon-button"
                    title="Duplicate choice"
                    aria-label={`Duplicate choice ${index + 1}`}
                    disabled={isEditing}
                    onClick={() => handleDuplicate(choice.id)}
                  >
                    <Copy size={17} />
                  </button>

                  <button
                    type="button"
                    className="admin-icon-button admin-icon-button-danger"
                    title="Delete choice"
                    aria-label={`Delete choice ${index + 1}`}
                    disabled={isEditing}
                    onClick={() => setDeleteChoiceId(choice.id)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {editor.mode === "create" && (
        <ChoiceForm
          key="create-choice"
          game={game}
          sceneId={scene.id}
          mode="create"
          onSave={handleSave}
          onCancel={closeEditor}
        />
      )}

      {editor.mode === "edit" && editingChoice && (
        <ChoiceForm
          key={editingChoice.id}
          game={game}
          sceneId={scene.id}
          mode="edit"
          choice={editingChoice}
          onSave={handleSave}
          onCancel={closeEditor}
        />
      )}

      {editor.mode === "edit" && !editingChoice && (
        <div className="choice-warning">
          This choice no longer exists.
          <button
            type="button"
            className="admin-button admin-button-secondary"
            onClick={closeEditor}
          >
            Close Editor
          </button>
        </div>
      )}

      {choiceToDelete && (
        <ConfirmDialog
          title="Delete Choice?"
          message={
            `Delete "${choiceToDelete.text}"? ` +
            `The destination node will not be deleted.`
          }
          confirmLabel="Delete Choice"
          onConfirm={handleDelete}
          onCancel={() => setDeleteChoiceId(null)}
        />
      )}
    </section>
  );
}
